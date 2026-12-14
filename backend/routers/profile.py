from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from config import settings
from database import get_db
from models import (
    User,
    HealthProfile,
    MedicalCondition,
    DailyRoutineItem,
    FoodLog,
    ExercisePreference,
    MedicationReminder,
)
from schemas import ProfileUpdateRequest, LogHealthActivityRequest
from security import get_current_user
from services.safety_engine import classify_population_context, compute_bmi
from services.history_service import record_history
from services.adaptive_engine import rebuild_daily_routine
from services.exercise_engine import suggest_daily_ai_workout
from services.food_engine import generate_pantry_diet_plan

router = APIRouter(prefix="/api/profile", tags=["profile"])

CLINICAL_FIELDS = {"doctor_restricted_activity", "doctor_clearance_status", "doctor_instructions", "pregnancy_status"}
ABILITY_FIELDS = {
    "can_walk_independently", "can_stand_few_minutes", "can_sit_comfortably",
    "can_lift_arms", "can_bend_knees", "can_low_impact", "pain_during_exercise", "mobility_limitations"
}
DIET_FIELDS = {
    "wake_time", "breakfast_time", "lunch_time", "dinner_time", "sleep_time",
    "dietary_type", "liked_foods", "disliked_foods", "allergies", "food_budget", "cooking_preference"
}


def _mask_key(val: str) -> str:
    if not val:
        return ""
    if len(val) <= 8:
        return "****"
    return f"{val[:4]}...{val[-4:]}"


def serialize_profile(profile: HealthProfile, conditions: list[MedicalCondition]) -> dict:
    safety_ctx = classify_population_context(profile, conditions)
    has_env_gemini = bool(settings.gemini_api_key)
    has_env_openai = bool(settings.openai_api_key)
    return {
        "user_id": profile.user_id,
        "age": profile.age,
        "sex": profile.sex,
        "height_cm": profile.height_cm,
        "weight_kg": profile.weight_kg,
        "bmi": compute_bmi(profile.height_cm, profile.weight_kg),
        "weight_goal": profile.weight_goal,
        "population_category": profile.population_category,
        "pregnancy_status": profile.pregnancy_status,
        "pregnancy_notes": profile.pregnancy_notes,
        "occupation": profile.occupation,
        "lifestyle_summary": profile.lifestyle_summary,
        "available_exercise_minutes": profile.available_exercise_minutes,
        "preferred_workout_time": profile.preferred_workout_time,
        "activity_level": profile.activity_level,
        "can_walk_independently": profile.can_walk_independently,
        "can_stand_few_minutes": profile.can_stand_few_minutes,
        "can_sit_comfortably": profile.can_sit_comfortably,
        "can_lift_arms": profile.can_lift_arms,
        "can_bend_knees": profile.can_bend_knees,
        "can_low_impact": profile.can_low_impact,
        "pain_during_exercise": profile.pain_during_exercise,
        "doctor_restricted_activity": profile.doctor_restricted_activity,
        "mobility_limitations": profile.mobility_limitations or [],
        "doctor_clearance_status": profile.doctor_clearance_status,
        "doctor_instructions": profile.doctor_instructions,
        "wake_time": profile.wake_time,
        "breakfast_time": profile.breakfast_time,
        "lunch_time": profile.lunch_time,
        "dinner_time": profile.dinner_time,
        "sleep_time": profile.sleep_time,
        "dietary_type": profile.dietary_type,
        "liked_foods": profile.liked_foods or [],
        "disliked_foods": profile.disliked_foods or [],
        "allergies": profile.allergies or [],
        "food_budget": profile.food_budget,
        "cooking_preference": profile.cooking_preference,
        "health_goals": profile.health_goals or [],
        "allow_external_ai_for_docs": profile.allow_external_ai_for_docs,
        "allow_external_ai_for_chat": profile.allow_external_ai_for_chat,
        "ai_provider_preference": profile.ai_provider_preference,
        "has_gemini_key": bool(profile.custom_gemini_key or has_env_gemini),
        "has_openai_key": bool(profile.custom_openai_key or has_env_openai),
        "masked_gemini_key": _mask_key(profile.custom_gemini_key),
        "masked_openai_key": _mask_key(profile.custom_openai_key),
        "dark_mode": profile.dark_mode,
        "large_text_mode": profile.large_text_mode,
        "routine_paused": profile.routine_paused,
        "onboarding_completed": profile.onboarding_completed,
        "safety_context": safety_ctx,
    }


@router.get("")
def get_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == current_user.id).first()
    if not profile:
        profile = HealthProfile(user_id=current_user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    conditions = db.query(MedicalCondition).filter(MedicalCondition.user_id == current_user.id, MedicalCondition.is_active == True).all()
    return serialize_profile(profile, conditions)


@router.put("")
def update_profile(req: ProfileUpdateRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found.")

    data = req.model_dump(exclude_unset=True)
    reason = data.pop("change_reason", "User updated profile")
    reassess_needed = False

    for field, new_val in data.items():
        if not hasattr(profile, field):
            continue
        old_val = getattr(profile, field)
        if old_val == new_val:
            continue

        # Never log raw API keys in history
        is_secret = field in ("custom_gemini_key", "custom_openai_key")
        setattr(profile, field, new_val)

        if not is_secret:
            cat = "ability" if field in ABILITY_FIELDS else "diet" if field in DIET_FIELDS else "profile"
            is_clin = field in CLINICAL_FIELDS
            record_history(
                db=db,
                user_id=current_user.id,
                category=cat,
                field_path=field,
                previous_value=old_val,
                new_value=new_val,
                reason=reason or "Profile update",
                actor="user",
                is_clinical_record=is_clin,
                reversible=not is_clin,
            )
            if field not in ("dark_mode", "large_text_mode", "allow_external_ai_for_docs", "allow_external_ai_for_chat", "ai_provider_preference"):
                reassess_needed = True

    db.commit()
    db.refresh(profile)

    if reassess_needed:
        rebuild_daily_routine(db, current_user.id)

    conditions = db.query(MedicalCondition).filter(MedicalCondition.user_id == current_user.id, MedicalCondition.is_active == True).all()
    return {
        "profile": serialize_profile(profile, conditions),
        "reassessed": reassess_needed,
    }


def _compute_health_summary(db: Session, user_id: int) -> dict:
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == user_id).first()
    conditions = db.query(MedicalCondition).filter(MedicalCondition.user_id == user_id, MedicalCondition.is_active == True).all()
    prefs = db.query(ExercisePreference).filter(ExercisePreference.user_id == user_id).all()
    meds = db.query(MedicationReminder).filter(MedicationReminder.user_id == user_id, MedicationReminder.is_active == True).all()

    today_str = date.today().isoformat()
    routine_items = db.query(DailyRoutineItem).filter(
        DailyRoutineItem.user_id == user_id,
        DailyRoutineItem.plan_date == today_str,
    ).all()
    ex_items = [i for i in routine_items if i.item_type == "exercise"]
    completed_mins = sum(i.duration_minutes for i in ex_items if i.status == "completed")
    planned_mins = sum(i.duration_minutes for i in ex_items)

    food_logs = db.query(FoodLog).filter(FoodLog.user_id == user_id).order_by(FoodLog.created_at.desc()).limit(10).all()
    green_count = sum(1 for f in food_logs if f.rating == "GREEN")
    yellow_count = sum(1 for f in food_logs if f.rating == "YELLOW")
    red_count = sum(1 for f in food_logs if f.rating == "RED")

    # Compute readiness & upgraded next-step workout + food suggestions based on latest completion & pantry
    doable_ids = [p.exercise_id for p in prefs if p.preference in ("can_do", "enjoy")]
    next_mins = max(10, (profile.available_exercise_minutes or 20) + (5 if completed_mins >= (profile.available_exercise_minutes or 20) else 0))
    upgraded_workout = suggest_daily_ai_workout(
        profile=profile,
        conditions=conditions,
        prefs=prefs,
        available_minutes=min(next_mins, 45),
        selected_exercise_ids=doable_ids,
        completed_today_mins=completed_mins,
    )
    commodities = profile.liked_foods or ["Idli / Dosa Batter", "Dal / Lentils", "Vegetables / Sabzi", "Curd / Yogurt"]
    upgraded_diet = generate_pantry_diet_plan(profile, conditions, commodities, completed_mins)

    readiness_score = min(100, 55 + min(25, completed_mins) + green_count * 5 - red_count * 8)
    status_label = (
        "Thriving & Balanced" if readiness_score >= 80 else "On Track" if readiness_score >= 60 else "Gentle Care Needed"
    )

    return {
        "readiness_score": readiness_score,
        "status_label": status_label,
        "completed_workout_minutes": completed_mins,
        "planned_workout_minutes": planned_mins,
        "food_counts": {"green": green_count, "yellow": yellow_count, "red": red_count},
        "active_conditions": [c.name for c in conditions],
        "active_medications_count": len(meds),
        "pantry_commodities": commodities,
        "upgraded_workout": upgraded_workout,
        "upgraded_diet": upgraded_diet,
    }


@router.get("/health-summary")
def get_health_summary(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _compute_health_summary(db, current_user.id)


@router.post("/log-activity")
def log_health_activity(
    req: LogHealthActivityRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    today_str = date.today().isoformat()
    if req.activity_type == "workout":
        item = DailyRoutineItem(
            user_id=current_user.id,
            plan_date=today_str,
            time_slot="Completed",
            title=f"Completed Workout: {req.title}",
            item_type="exercise",
            duration_minutes=max(5, req.minutes or 15),
            description=req.notes or "Logged from AI Workout Planner — Health Summary automatically upgraded.",
            status="completed",
            sort_order=99,
        )
        db.add(item)
        record_history(
            db=db,
            user_id=current_user.id,
            category="routine",
            field_path="workout_completed",
            previous_value=None,
            new_value={"title": req.title, "minutes": req.minutes, "calories_est": req.calories_est},
            reason="Completed daily workout; AI upgraded health summary and next plan",
            actor="undo_ai",
            is_clinical_record=False,
            reversible=False,
        )
    elif req.activity_type == "meal":
        db.add(FoodLog(
            user_id=current_user.id,
            food_name=req.title,
            rating=req.food_rating if req.food_rating in ("GREEN", "YELLOW", "RED") else "GREEN",
            analysis_json={"logged_meal": True, "notes": req.notes},
        ))
        record_history(
            db=db,
            user_id=current_user.id,
            category="diet",
            field_path="meal_completed",
            previous_value=None,
            new_value={"meal": req.title, "rating": req.food_rating},
            reason="Logged meal adherence; AI refreshed health & food recommendations",
            actor="undo_ai",
            is_clinical_record=False,
            reversible=False,
        )
    else:
        raise HTTPException(status_code=400, detail="activity_type must be 'workout' or 'meal'.")

    db.commit()
    summary = _compute_health_summary(db, current_user.id)
    return {"logged": True, "health_summary": summary}
