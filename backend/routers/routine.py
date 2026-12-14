from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import User, HealthProfile, MedicalCondition, DailyRoutineItem
from schemas import RoutineActionRequest
from security import get_current_user
from services.adaptive_engine import rebuild_daily_routine, build_adaptive_insights
from services.safety_engine import classify_population_context
from services.exercise_engine import EXERCISE_MAP

router = APIRouter(prefix="/api/routine", tags=["routine"])


def _serialize_item(it: DailyRoutineItem) -> dict:
    return {
        "id": it.id,
        "plan_date": it.plan_date,
        "time_slot": it.time_slot,
        "title": it.title,
        "item_type": it.item_type,
        "duration_minutes": it.duration_minutes,
        "description": it.description,
        "status": it.status,
        "skip_reason": it.skip_reason,
        "alternative_offered": it.alternative_offered,
    }


@router.get("/today")
def get_today_routine(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    today_str = date.today().isoformat()
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == current_user.id).first()
    conditions = db.query(MedicalCondition).filter(MedicalCondition.user_id == current_user.id, MedicalCondition.is_active == True).all()
    items = (
        db.query(DailyRoutineItem)
        .filter(DailyRoutineItem.user_id == current_user.id, DailyRoutineItem.plan_date == today_str)
        .order_by(DailyRoutineItem.time_slot.asc(), DailyRoutineItem.sort_order.asc())
        .all()
    )
    if not items:
        rebuilt = rebuild_daily_routine(db, current_user.id, today_str)
        items = rebuilt["items"]

    exercise_items = [i for i in items if i.item_type == "exercise"]
    planned_mins = sum(i.duration_minutes for i in exercise_items)
    completed_mins = sum(i.duration_minutes for i in exercise_items if i.status == "completed")
    remaining_mins = max(0, planned_mins - completed_mins)

    safety_ctx = classify_population_context(profile, conditions)
    insights = build_adaptive_insights(profile, conditions, safety_ctx, EXERCISE_MAP["walking"])

    return {
        "plan_date": today_str,
        "routine_paused": profile.routine_paused if profile else False,
        "activity_progress": {
            "planned_minutes": planned_mins,
            "completed_minutes": completed_mins,
            "remaining_minutes": remaining_mins,
            "completion_pct": round((completed_mins / planned_mins) * 100) if planned_mins else 0,
        },
        "insights": insights,
        "items": [_serialize_item(i) for i in items],
    }


@router.post("/rebuild")
def rebuild_routine(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    result = rebuild_daily_routine(db, current_user.id)
    return {
        "rebuilt": True,
        "plan_date": result["plan_date"],
        "primary_exercise": result["primary_exercise"]["name"],
        "insights": result["insights"],
        "items": [_serialize_item(i) for i in result["items"]],
    }


@router.post("/item/{item_id}/action")
def act_on_routine_item(
    item_id: int,
    req: RoutineActionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == current_user.id).first()
    if req.action == "pause":
        profile.routine_paused = True
        db.commit()
        return {"routine_paused": True, "message": "Your routine is paused guilt-free. Resume anytime you feel ready."}
    if req.action == "resume":
        profile.routine_paused = False
        db.commit()
        return {"routine_paused": False, "message": "Welcome back! Your routine is active again."}

    item = db.query(DailyRoutineItem).filter(DailyRoutineItem.id == item_id, DailyRoutineItem.user_id == current_user.id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Routine item not found.")

    if req.action == "complete":
        item.status = "completed"
        msg = "Marked complete — great job taking care of yourself today!"
    elif req.action == "skip":
        item.status = "skipped"
        item.skip_reason = req.skip_reason or "Skipped for today"
        item.alternative_offered = "Would you like to reschedule for later or swap to a gentle 5-minute breathing break?"
        msg = "That's completely okay. Would you like to reschedule or choose an easier 5-minute alternative?"
    elif req.action == "reschedule" and req.time_slot:
        item.time_slot = req.time_slot
        item.status = "pending"
        msg = f"Rescheduled to {req.time_slot}."
    elif req.action == "alternative":
        item.title = "Easier Alternative: 5-Min Gentle Breathing & Neck/Shoulder Release"
        item.duration_minutes = 5
        item.description = "Low-effort restorative alternative adapted for low energy or limited time."
        item.status = "pending"
        msg = "Switched to a gentle 5-minute restorative alternative."
    else:
        raise HTTPException(status_code=400, detail="Unsupported routine action.")

    db.commit()
    db.refresh(item)
    return {"item": _serialize_item(item), "message": msg}
