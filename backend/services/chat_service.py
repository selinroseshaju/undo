"""
UNDO AI Health Assistant Service.
1) Runs deterministic emergency red-flag check FIRST (cannot be bypassed by LLM).
2) Uses the user's authorized complete health profile, conditions, medications, and routine.
3) Supports real interactive profile/routine actions (knee pain -> flag limitation & reassess,
   missed workout -> gentle reschedule/easier option, short time window -> adapt duration,
   'can I eat X?' -> live food analyzer).
4) Calls Gemini or OpenAI when API key + consent are active, or transparently uses
   UNDO Clinical Engine (Demo / Local Mode) without faking an external API call.
"""

import re
from datetime import date
from typing import Dict, List, Any, Tuple
import httpx
from sqlalchemy.orm import Session

from config import settings
from models import (
    HealthProfile,
    MedicalCondition,
    ExercisePreference,
    DailyRoutineItem,
    DoctorAppointment,
    MedicationReminder,
    ChatMessage,
)
from services.safety_engine import detect_emergency, emergency_response_message, classify_population_context
from services.food_engine import analyze_food_for_profile
from services.adaptive_engine import rebuild_daily_routine
from services.history_service import record_history


async def handle_assistant_message(
    db: Session,
    user_id: int,
    user_message: str,
) -> Dict[str, Any]:
    msg_clean = (user_message or "").strip()
    user_row = ChatMessage(user_id=user_id, role="user", content=msg_clean)
    db.add(user_row)
    db.flush()

    # 1. Deterministic Emergency Check (LLM-independent)
    is_emergency, flags = detect_emergency(msg_clean)
    if is_emergency:
        reply = emergency_response_message(flags)
        bot_row = ChatMessage(
            user_id=user_id,
            role="assistant",
            content=reply,
            actions_taken=[{"type": "emergency_alert", "flags": flags}],
            safety_flag="emergency",
            mode="clinical_safety_engine",
        )
        db.add(bot_row)
        db.commit()
        return {
            "reply": reply,
            "safety_flag": "emergency",
            "actions_taken": bot_row.actions_taken,
            "mode": "clinical_safety_engine",
        }

    profile = db.query(HealthProfile).filter(HealthProfile.user_id == user_id).first()
    conditions = db.query(MedicalCondition).filter(MedicalCondition.user_id == user_id, MedicalCondition.is_active == True).all()
    prefs = db.query(ExercisePreference).filter(ExercisePreference.user_id == user_id).all()
    meds = db.query(MedicationReminder).filter(MedicationReminder.user_id == user_id, MedicationReminder.is_active == True).all()
    appts = db.query(DoctorAppointment).filter(DoctorAppointment.user_id == user_id, DoctorAppointment.status == "upcoming").all()

    lower = msg_clean.lower()
    actions_taken: List[Dict[str, Any]] = []
    structured_notes: List[str] = []

    # 2. Actionable Health Intelligence Hooks
    # Hook A: User reports knee pain or cannot do jumping jacks
    if profile and ("knee" in lower and ("hurt" in lower or "pain" in lower or "cannot" in lower or "can't" in lower)):
        old_limits = list(profile.mobility_limitations or [])
        if "knee_pain" not in old_limits:
            profile.mobility_limitations = old_limits + ["knee_pain"]
            record_history(
                db, user_id, "ability", "mobility_limitations", old_limits, profile.mobility_limitations,
                reason="Reported knee pain in UNDO AI Assistant", actor="undo_ai", is_clinical_record=False, reversible=True
            )
        old_pain = profile.pain_during_exercise
        profile.pain_during_exercise = True
        if not old_pain:
            record_history(
                db, user_id, "ability", "pain_during_exercise", old_pain, True,
                reason="Reported pain in UNDO AI Assistant", actor="undo_ai", is_clinical_record=False, reversible=True
            )
        # Mark jumping_jacks as cannot_do
        jj_pref = db.query(ExercisePreference).filter(
            ExercisePreference.user_id == user_id, ExercisePreference.exercise_id == "jumping_jacks"
        ).first()
        if jj_pref:
            prev_p = jj_pref.preference
            jj_pref.preference = "cannot_do"
            record_history(
                db, user_id, "exercise_pref", "exercise_pref:jumping_jacks", {"preference": prev_p}, {"preference": "cannot_do"},
                reason="Disabled jumping jacks due to knee pain", actor="undo_ai", is_clinical_record=False, reversible=True
            )
        else:
            db.add(ExercisePreference(user_id=user_id, exercise_id="jumping_jacks", category="Jumping jacks", preference="cannot_do", notes="Knee pain reported"))

        db.flush()
        rebuilt = rebuild_daily_routine(db, user_id)
        alt_name = rebuilt["primary_exercise"]["name"]
        actions_taken.append({"type": "adaptive_reassessment", "flag": "knee_pain", "new_activity": alt_name})
        structured_notes.append(
            f"Let's reconsider your activity plan right away. I have flagged knee pain in your profile, removed jumping movements (including Jumping Jacks), "
            f"and updated today's routine to a gentler low-impact option ({alt_name}).\n\n"
            "First, if your knee pain is new, swollen, or persistent, please check with a doctor or physiotherapist before resuming exercise. "
            "Would you like to explore seated chair mobility or gentle upper-body stretching instead?"
        )

    # Hook B: User has limited time today ("only 10 minutes", "15 mins")
    time_match = re.search(r"only\s*(\d{1,2})\s*(?:min|minute|minutes)", lower) or re.search(r"(\d{1,2})\s*(?:min|minutes)\s*today", lower)
    if profile and time_match:
        mins = max(5, min(int(time_match.group(1)), 60))
        old_mins = profile.available_exercise_minutes
        profile.available_exercise_minutes = mins
        record_history(
            db, user_id, "profile", "available_exercise_minutes", old_mins, mins,
            reason="Adjusted daily available exercise time via UNDO AI Assistant", actor="undo_ai", is_clinical_record=False, reversible=True
        )
        rebuilt = rebuild_daily_routine(db, user_id)
        actions_taken.append({"type": "routine_time_updated", "minutes": mins, "activity": rebuilt["primary_exercise"]["name"]})
        structured_notes.append(
            f"I've adapted your daily routine to fit your {mins}-minute window today using {rebuilt['primary_exercise']['name']}, "
            "keeping everything within your confirmed health limits. You can always undo this time change later in UNDO Health History."
        )

    # Hook C: Missed exercise today (supportive, non-guilt response)
    if any(p in lower for p in ["missed my exercise", "skipped my workout", "missed workout", "couldn't exercise", "could not exercise"]):
        today_str = date.today().isoformat()
        ex_item = db.query(DailyRoutineItem).filter(
            DailyRoutineItem.user_id == user_id,
            DailyRoutineItem.plan_date == today_str,
            DailyRoutineItem.item_type == "exercise",
        ).first()
        if ex_item and ex_item.status == "pending":
            ex_item.status = "skipped"
            ex_item.skip_reason = "Shared via UNDO AI Assistant"
            ex_item.alternative_offered = "5-minute gentle seated breathing or reschedule for tomorrow"
        actions_taken.append({"type": "supportive_skip_logged"})
        structured_notes.append(
            "That's completely okay — consistency matters more than perfection, and resting when needed is part of healthy care. "
            "Would you prefer to reschedule your session to later today/tomorrow, or try an easier 5-minute breathing or gentle stretch instead?"
        )

    # Hook D: "Can I eat <food>?"
    food_match = re.search(r"can i eat\s+(?:a\s+|an\s+|some\s+)?([a-zA-Z\s]+)\??", lower)
    if profile and food_match:
        food_query = food_match.group(1).strip(" ?.!").split(" right now")[0]
        analysis = analyze_food_for_profile(food_query, profile, conditions)
        actions_taken.append({"type": "food_analysis", "food": analysis["food_name"], "rating": analysis["rating"]})
        precautions = " ".join(analysis["precautions"][:2])
        structured_notes.append(
            f"Food Check for {analysis['food_name']} — Rating: {analysis['rating']}\n"
            f"• Summary: {analysis['suitability_summary']}\n"
            f"• Nutrition ({analysis['serving']}): ~{analysis['nutrition']['calories']} kcal, "
            f"{analysis['nutrition']['carbs_g']}g carbs, {analysis['nutrition']['protein_g']}g protein, {analysis['nutrition']['fiber_g']}g fiber.\n"
            f"• Portion & Guidance: {analysis['portion_guidance']} {precautions}"
        )

    # Hook E: Medication safety boundary check
    if any(kw in lower for kw in ["stop my medicine", "change my dose", "double my dose", "skip my pill", "prescribe"]):
        structured_notes.append(
            "Safety Reminder: UNDO never prescribes medications or changes prescribed doses or timings. "
            "Please contact your prescribing doctor or pharmacist before altering any medication."
        )

    # 3. Compose final response (external LLM if key + consent AND no purely deterministic override needed, else local clinical engine)
    mode = "clinical_engine"
    safety_ctx = classify_population_context(profile, conditions) if profile else {}
    reply_text = ""

    use_llm = (
        profile
        and profile.allow_external_ai_for_chat
        and profile.ai_provider_preference != "demo_local"
        and ((profile.custom_gemini_key or settings.gemini_api_key) or (profile.custom_openai_key or settings.openai_api_key))
    )

    if use_llm and not structured_notes:
        llm_reply, llm_mode = await _call_external_llm(profile, conditions, meds, appts, safety_ctx, msg_clean)
        if llm_reply:
            reply_text = llm_reply
            mode = llm_mode

    if not reply_text:
        if structured_notes:
            reply_text = "\n\n".join(structured_notes)
        else:
            reply_text = _build_contextual_clinical_reply(profile, conditions, meds, appts, safety_ctx, msg_clean)

    # Append clear medical disclaimer subtly when relevant
    disclaimer = "\n\n_Note: UNDO provides personalized educational & lifestyle guidance and does not replace your doctor._"
    final_reply = reply_text if "does not replace" in reply_text.lower() else reply_text + disclaimer

    bot_row = ChatMessage(
        user_id=user_id,
        role="assistant",
        content=final_reply,
        actions_taken=actions_taken,
        safety_flag="clearance_needed" if safety_ctx.get("requires_clearance") else "none",
        mode=mode,
    )
    db.add(bot_row)
    db.commit()

    return {
        "reply": final_reply,
        "safety_flag": bot_row.safety_flag,
        "actions_taken": actions_taken,
        "mode": mode,
    }


def _build_contextual_clinical_reply(
    profile: HealthProfile | None,
    conditions: List[MedicalCondition],
    meds: List[MedicationReminder],
    appts: List[DoctorAppointment],
    safety_ctx: Dict[str, Any],
    msg: str,
) -> str:
    cond_names = ", ".join(c.name for c in conditions) if conditions else "no confirmed condition recorded yet"
    lower = msg.lower()

    if any(w in lower for w in ["appointment", "doctor", "visit"]):
        if appts:
            nxt = appts[0]
            return (
                f"Your next upcoming appointment is with {nxt.doctor_name} ({nxt.specialty or 'Clinician'}) "
                f"on {nxt.appointment_date} at {nxt.appointment_time} at {nxt.hospital_name or 'your clinic'}. "
                "You can manage reminders or add follow-up dates in Doctor Appointments."
            )
        return "You don't have any upcoming appointments scheduled yet. You can add one with hospital and follow-up details in the Doctor Appointments page."

    if any(w in lower for w in ["medication", "medicine", "pill", "tablet"]):
        if meds:
            med_list = "; ".join(f"{m.medication_name} ({m.dosage}, {m.frequency})" for m in meds[:4])
            return (
                f"Your active prescription reminders are: {med_list}. "
                "UNDO follows your clinician's instructions strictly and never modifies doses or timings."
            )
        return "You have no medication reminders saved yet. Upload a prescription or add your prescribed schedule under Medication Reminders."

    if any(w in lower for w in ["exercise", "workout", "plan", "routine"]):
        clearance_note = (
            " Because your profile currently requires clinician clearance, only gentle restorative or doctor-cleared options are recommended."
            if safety_ctx.get("requires_clearance")
            else ""
        )
        return (
            f"Based on your profile ({profile.population_category if profile else 'general'}, conditions: {cond_names}, "
            f"available time: {profile.available_exercise_minutes if profile else 20} min/day), your routine avoids any restricted movements.{clearance_note} "
            "Try asking me things like 'I have only 10 minutes today', 'My knees hurt', or 'Can I eat mango?'."
        )

    return (
        f"I'm UNDO AI Assistant, synced with your health profile ({cond_names}). "
        "I can help explain medical terms or reports in simple English, evaluate whether a food suits your profile ('Can I eat banana?'), "
        "adapt your exercise routine when your schedule or pain changes ('I have only 10 minutes today'), or review upcoming appointments and medications."
    )


async def _call_external_llm(
    profile: HealthProfile,
    conditions: List[MedicalCondition],
    meds: List[MedicationReminder],
    appts: List[DoctorAppointment],
    safety_ctx: Dict[str, Any],
    user_msg: str,
) -> Tuple[str | None, str]:
    gemini_key = profile.custom_gemini_key or settings.gemini_api_key
    openai_key = profile.custom_openai_key or settings.openai_api_key
    pref = profile.ai_provider_preference or "auto"

    context_summary = (
        f"User profile: age={profile.age}, category={profile.population_category}, "
        f"pregnancy={profile.pregnancy_status}, available_minutes={profile.available_exercise_minutes}, "
        f"conditions={[c.name for c in conditions]}, blocked_exercise_tags={safety_ctx.get('blocked_tags')}, "
        f"requires_clearance={safety_ctx.get('requires_clearance')}, allergies={profile.allergies}, "
        f"medications={[m.medication_name for m in meds]}, upcoming_appointments={len(appts)}."
    )
    sys_prompt = (
        "You are UNDO AI Assistant, a warm, cautious, personalized healthcare lifestyle companion. "
        "Never diagnose diseases, never prescribe or change medications, never recommend blocked exercises, "
        "and keep responses concise, empathetic, and practical. Context: " + context_summary
    )

    try:
        if openai_key and pref in ("auto", "openai"):
            async with httpx.AsyncClient(timeout=20.0) as client:
                r = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {openai_key}"},
                    json={
                        "model": "gpt-4o-mini",
                        "messages": [
                            {"role": "system", "content": sys_prompt},
                            {"role": "user", "content": user_msg},
                        ],
                        "temperature": 0.4,
                    },
                )
                if r.status_code == 200:
                    return r.json()["choices"][0]["message"]["content"], "openai"

        if gemini_key and pref in ("auto", "gemini"):
            async with httpx.AsyncClient(timeout=20.0) as client:
                r = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={gemini_key}",
                    json={
                        "contents": [{"parts": [{"text": f"{sys_prompt}\n\nUser: {user_msg}"}]}],
                        "generationConfig": {"temperature": 0.4},
                    },
                )
                if r.status_code == 200:
                    return r.json()["candidates"][0]["content"]["parts"][0]["text"], "gemini"
    except Exception:
        return None, "clinical_engine"
    return None, "clinical_engine"
