"""
Centralized Adaptive Health Intelligence Engine for UNDO.
Rebuilds daily routines and re-evaluates safety whenever medical conditions,
physical capabilities, schedule, or preferences change.
"""

from datetime import date
from typing import Dict, List, Any
from sqlalchemy.orm import Session

from models import (
    HealthProfile,
    MedicalCondition,
    ExercisePreference,
    DailyRoutineItem,
    MedicationReminder,
)
from services.safety_engine import classify_population_context
from services.exercise_engine import EXERCISE_LIBRARY, evaluate_exercise_eligibility
from services.food_engine import generate_personalized_diet_plan


def _add_minutes(hhmm: str, add_mins: int) -> str:
    try:
        h, m = map(int, hhmm.split(":"))
        total = (h * 60 + m + add_mins) % (24 * 60)
        return f"{total // 60:02d}:{total % 60:02d}"
    except Exception:
        return hhmm


def _pick_workout_time(profile: HealthProfile) -> str:
    pref = (profile.preferred_workout_time or "morning").lower()
    if pref == "afternoon":
        return "16:30"
    if pref == "evening":
        return "18:00"
    if profile.population_category == "office_worker" and pref == "flexible":
        return "17:45"
    # Default morning ~90 min after wake
    return _add_minutes(profile.wake_time or "07:00", 90)


def rebuild_daily_routine(db: Session, user_id: int, plan_date: str | None = None) -> Dict[str, Any]:
    target_date = plan_date or date.today().isoformat()
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == user_id).first()
    if not profile:
        return {"items": [], "insights": []}

    conditions = db.query(MedicalCondition).filter(MedicalCondition.user_id == user_id, MedicalCondition.is_active == True).all()
    prefs = db.query(ExercisePreference).filter(ExercisePreference.user_id == user_id).all()
    meds = db.query(MedicationReminder).filter(MedicationReminder.user_id == user_id, MedicationReminder.is_active == True).all()

    safety_ctx = classify_population_context(profile, conditions)
    pref_map = {p.exercise_id: p for p in prefs}

    # Select best primary safe activity
    evaluated = [evaluate_exercise_eligibility(ex, profile, safety_ctx, pref_map) for ex in EXERCISE_LIBRARY]
    safe_pool = [e for e in evaluated if e["eligibility"] != "restricted"]
    safe_pool.sort(
        key=lambda e: (
            0 if e["user_preference"] == "enjoy" else 1,
            0 if e["eligibility"] == "eligible" else 1,
            0 if (profile.population_category == "office_worker" and "desk_friendly" in e["tags"]) else 1,
        )
    )
    primary_ex = safe_pool[0] if safe_pool else evaluated[4]  # breathing_exercises fallback

    avail_mins = max(5, min(profile.available_exercise_minutes or 20, 60))
    if safety_ctx["is_bedridden"]:
        avail_mins = min(avail_mins, 12)
    elif safety_ctx["requires_clearance"] and avail_mins > 20:
        avail_mins = 15

    diet_plan = generate_personalized_diet_plan(profile, conditions)
    meals_by_slot = {m["slot"]: m for m in diet_plan["meals"]}

    # Remove only pending items for today (keep completed/skipped logs intact if rebuilding mid-day, or replace full schedule)
    db.query(DailyRoutineItem).filter(
        DailyRoutineItem.user_id == user_id,
        DailyRoutineItem.plan_date == target_date,
    ).delete()

    workout_time = _pick_workout_time(profile)
    wake_t = profile.wake_time or "07:00"
    bk_t = profile.breakfast_time or "07:30"
    lunch_t = profile.lunch_time or "13:00"
    din_t = profile.dinner_time or "19:30"
    sleep_t = profile.sleep_time or "22:00"
    prep_rest_t = _add_minutes(sleep_t, -45)

    schedule_draft = [
        (wake_t, "Wake Up & Gentle Hydration", "wake", 10, "Start calmly with a glass of water and unhurried breathing."),
        (bk_t, f"Breakfast: {meals_by_slot.get('Breakfast', {}).get('suggestion', 'Balanced breakfast')}", "meal", 25, "Aligned to your preferred breakfast timing and medical diet profile."),
        (
            workout_time,
            f"Recommended Activity: {primary_ex['name']}" if not safety_ctx["requires_clearance"] else f"Gentle Guided Activity (Clinician-Cleared Scope): {primary_ex['name']}",
            "exercise",
            avail_mins,
            f"{primary_ex['description']} ({'Clinician clearance note active.' if safety_ctx['requires_clearance'] else 'Tailored to your abilities.'})",
        ),
        ("11:00", "Mid-Day Hydration & Stretch Check", "hydration", 5, "Sip water and check posture or comfort."),
        (lunch_t, f"Lunch: {meals_by_slot.get('Lunch', {}).get('suggestion', 'Balanced lunch')}", "meal", 30, "Steady balanced meal matched to your cultural and dietary preferences."),
        ("16:30", "Optional Light Movement / Breathing Break", "exercise" if profile.population_category == "office_worker" else "hydration", 10, "Optional desk posture reset or calm breathing — skip guilt-free if tired."),
        (din_t, f"Dinner: {meals_by_slot.get('Dinner', {}).get('suggestion', 'Light warm dinner')}", "meal", 30, "Light, easy-to-digest evening meal."),
        (prep_rest_t, "Wind Down & Prepare for Rest", "rest", 20, "Dim screens, log any symptoms/notes, and prepare for restful sleep."),
    ]

    # Add prescribed medication schedule slots (never altering clinician timing/dose)
    for med in meds:
        for t in (med.scheduled_times or ["08:00"]):
            schedule_draft.append((
                t,
                f"Medication Reminder: {med.medication_name} ({med.dosage})",
                "medication",
                5,
                f"As prescribed ({med.frequency}). {med.instructions}".strip(),
            ))

    schedule_draft.sort(key=lambda x: x[0])

    created_items = []
    for idx, (t, title, itype, dur, desc) in enumerate(schedule_draft):
        item = DailyRoutineItem(
            user_id=user_id,
            plan_date=target_date,
            time_slot=t,
            title=title,
            item_type=itype,
            duration_minutes=dur,
            description=desc,
            status="pending",
            sort_order=idx,
        )
        db.add(item)
        created_items.append(item)

    db.commit()
    for it in created_items:
        db.refresh(it)

    insights = build_adaptive_insights(profile, conditions, safety_ctx, primary_ex)
    return {
        "plan_date": target_date,
        "primary_exercise": primary_ex,
        "safety_context": safety_ctx,
        "insights": insights,
        "items": created_items,
    }


def build_adaptive_insights(
    profile: HealthProfile,
    conditions: List[MedicalCondition],
    safety_ctx: Dict[str, Any],
    primary_ex: Dict[str, Any],
) -> List[str]:
    insights: List[str] = []
    if safety_ctx["requires_clearance"]:
        insights.append(
            "Safety Gate Active: Your profile has clinician-defined considerations ("
            + "; ".join(safety_ctx["clearance_reasons"][:2])
            + "). Activities stay gentle until cleared."
        )
    if safety_ctx["has_knee_issue"]:
        insights.append("Knee Protection On: High-impact jumping and deep squats are excluded from your recommendations.")
    if safety_ctx["is_pregnant"]:
        insights.append("Pregnancy Adaptation: Routines avoid fall risk, jumping, and prolonged flat-back positions.")
    if safety_ctx["is_bedridden"]:
        insights.append("Bed-Based Care Mode: Only clinician-permitted gentle bed mobility and breathing are shown.")
    if safety_ctx["is_underweight"]:
        insights.append("Nutrition-First Focus: Calorie-burning targets are disabled to protect lean energy reserves.")
    if profile.population_category == "office_worker":
        insights.append(f"Workday Fit: Activity scheduled for { _pick_workout_time(profile) } ({profile.available_exercise_minutes} min) plus a short desk stretch break.")
    if not insights:
        insights.append(f"Plan tailored around {primary_ex['name']} for {profile.available_exercise_minutes or 20} minutes/day based on your confirmed preferences.")
    return insights
