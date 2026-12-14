from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import User, HealthProfile, MedicalCondition, ExercisePreference, WorkoutPlan, DailyRoutineItem
from schemas import ExercisePreferenceRequest, BuildWorkoutRequest, SuggestDailyWorkoutRequest
from security import get_current_user
from services.exercise_engine import get_personalized_exercise_catalog, build_my_body_my_workout, suggest_daily_ai_workout
from services.history_service import record_history
from services.adaptive_engine import rebuild_daily_routine

router = APIRouter(prefix="/api/exercises", tags=["exercises"])


@router.get("/catalog")
def get_exercise_catalog(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found.")
    conditions = db.query(MedicalCondition).filter(MedicalCondition.user_id == current_user.id, MedicalCondition.is_active == True).all()
    prefs = db.query(ExercisePreference).filter(ExercisePreference.user_id == current_user.id).all()
    return get_personalized_exercise_catalog(profile, conditions, prefs)


@router.put("/preference")
def set_exercise_preference(
    req: ExercisePreferenceRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    valid_prefs = {"can_do", "enjoy", "difficult", "cannot_do", "doctor_restricted"}
    if req.preference not in valid_prefs:
        raise HTTPException(status_code=400, detail="Invalid preference value.")

    existing = (
        db.query(ExercisePreference)
        .filter(ExercisePreference.user_id == current_user.id, ExercisePreference.exercise_id == req.exercise_id)
        .first()
    )
    prev_val = existing.preference if existing else "can_do"
    if existing:
        existing.preference = req.preference
        existing.notes = req.notes
    else:
        existing = ExercisePreference(
            user_id=current_user.id,
            exercise_id=req.exercise_id,
            category=req.category,
            preference=req.preference,
            notes=req.notes,
        )
        db.add(existing)

    is_clin = req.preference == "doctor_restricted"
    record_history(
        db=db,
        user_id=current_user.id,
        category="exercise_pref",
        field_path=f"exercise_pref:{req.exercise_id}",
        previous_value={"preference": prev_val},
        new_value={"preference": req.preference},
        reason=req.notes or f"Updated preference for {req.category}",
        actor="user",
        is_clinical_record=is_clin,
        reversible=not is_clin,
    )
    db.commit()
    rebuild_daily_routine(db, current_user.id)

    return {"exercise_id": req.exercise_id, "preference": req.preference, "reassessed": True}


@router.post("/build-workout")
def build_custom_workout(
    req: BuildWorkoutRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found.")
    conditions = db.query(MedicalCondition).filter(MedicalCondition.user_id == current_user.id, MedicalCondition.is_active == True).all()
    prefs = db.query(ExercisePreference).filter(ExercisePreference.user_id == current_user.id).all()

    result = build_my_body_my_workout(
        profile=profile,
        conditions=conditions,
        prefs=prefs,
        requested_exercise_id=req.exercise_id,
        target_calories=req.target_calories,
        available_minutes=req.available_minutes,
    )

    saved = WorkoutPlan(
        user_id=current_user.id,
        title=f"My Body, My Workout – {result['selected_exercise_name']}",
        target_calories=req.target_calories,
        selected_exercise_id=result["selected_exercise_id"],
        selected_exercise_name=result["selected_exercise_name"],
        estimated_duration_min=result["estimated_duration_min"],
        estimated_reps=result["estimated_reps"],
        estimated_calories_min=result["estimated_calories_min"],
        estimated_calories_max=result["estimated_calories_max"],
        rest_period=result["rest_period"],
        weekly_frequency=result["weekly_frequency"],
        safety_considerations=result["safety_considerations"],
        assumptions=result["assumptions"],
        alternative_used=result["alternative_used"],
        alternative_reason=result["alternative_reason"],
        clearance_required=result["clearance_required"],
    )
    db.add(saved)
    db.commit()
    db.refresh(saved)
    result["saved_plan_id"] = saved.id
    return result


@router.post("/suggest-daily")
def suggest_daily_workout(
    req: SuggestDailyWorkoutRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found.")
    conditions = db.query(MedicalCondition).filter(MedicalCondition.user_id == current_user.id, MedicalCondition.is_active == True).all()
    prefs = db.query(ExercisePreference).filter(ExercisePreference.user_id == current_user.id).all()

    today_str = date.today().isoformat()
    completed_mins = sum(
        i.duration_minutes
        for i in db.query(DailyRoutineItem).filter(
            DailyRoutineItem.user_id == current_user.id,
            DailyRoutineItem.plan_date == today_str,
            DailyRoutineItem.item_type == "exercise",
            DailyRoutineItem.status == "completed",
        ).all()
    )

    if req.available_minutes and profile.available_exercise_minutes != req.available_minutes:
        profile.available_exercise_minutes = req.available_minutes
        db.commit()

    return suggest_daily_ai_workout(
        profile=profile,
        conditions=conditions,
        prefs=prefs,
        available_minutes=req.available_minutes,
        selected_exercise_ids=req.selected_exercise_ids,
        completed_today_mins=completed_mins,
    )


@router.get("/plans")
def get_saved_workouts(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plans = (
        db.query(WorkoutPlan)
        .filter(WorkoutPlan.user_id == current_user.id)
        .order_by(WorkoutPlan.created_at.desc())
        .limit(10)
        .all()
    )
    return {
        "plans": [
            {
                "id": p.id,
                "title": p.title,
                "selected_exercise_name": p.selected_exercise_name,
                "estimated_duration_min": p.estimated_duration_min,
                "estimated_reps": p.estimated_reps,
                "estimated_calories_min": p.estimated_calories_min,
                "estimated_calories_max": p.estimated_calories_max,
                "rest_period": p.rest_period,
                "weekly_frequency": p.weekly_frequency,
                "safety_considerations": p.safety_considerations,
                "assumptions": p.assumptions,
                "alternative_used": p.alternative_used,
                "alternative_reason": p.alternative_reason,
                "clearance_required": p.clearance_required,
                "created_at": p.created_at.isoformat() if p.created_at else None,
            }
            for p in plans
        ]
    }
