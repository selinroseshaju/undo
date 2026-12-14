from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import User, HealthHistoryEvent, MedicalCondition
from schemas import VerifiedMedicalCorrectionRequest
from security import get_current_user
from services.history_service import undo_preference_event, record_history
from services.adaptive_engine import rebuild_daily_routine

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("")
def list_health_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    events = (
        db.query(HealthHistoryEvent)
        .filter(HealthHistoryEvent.user_id == current_user.id)
        .order_by(HealthHistoryEvent.created_at.desc())
        .limit(80)
        .all()
    )
    return {
        "events": [
            {
                "id": e.id,
                "actor": e.actor,
                "category": e.category,
                "field_path": e.field_path,
                "previous_value": e.previous_value,
                "new_value": e.new_value,
                "reason": e.reason,
                "is_clinical_record": e.is_clinical_record,
                "reversible": e.reversible,
                "undone": e.undone,
                "verified_by_user": e.verified_by_user,
                "created_at": e.created_at.isoformat() if e.created_at else None,
            }
            for e in events
        ]
    }


@router.post("/undo/{event_id}")
def undo_event(event_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ok, msg, ev = undo_preference_event(db, current_user.id, event_id)
    if not ok:
        raise HTTPException(status_code=400, detail=msg)
    rebuild_daily_routine(db, current_user.id)
    return {"undone": True, "message": msg, "audit_event_id": ev.id if ev else None}


@router.post("/verify-medical-correction")
def verify_medical_correction(
    req: VerifiedMedicalCorrectionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Preserves full medical audit trail when correcting a medical entry — never erases prior clinical history.
    """
    cond = db.query(MedicalCondition).filter(
        MedicalCondition.id == req.condition_id, MedicalCondition.user_id == current_user.id
    ).first()
    if not cond:
        raise HTTPException(status_code=404, detail="Medical condition entry not found.")

    prev_snapshot = {"name": cond.name, "status": cond.status, "is_active": cond.is_active}
    if req.corrected_name:
        cond.name = req.corrected_name.strip()
    if req.corrected_status:
        cond.status = req.corrected_status
    if req.is_active is not None:
        cond.is_active = req.is_active

    new_snapshot = {"name": cond.name, "status": cond.status, "is_active": cond.is_active}
    audit = record_history(
        db=db,
        user_id=current_user.id,
        category="medical_condition",
        field_path=f"verified_correction:condition_{cond.id}",
        previous_value=prev_snapshot,
        new_value=new_snapshot,
        reason=f"Verified clinical correction: {req.verification_note}",
        actor="user",
        is_clinical_record=True,
        reversible=False,
        verified_by_user=True,
    )
    db.commit()
    db.refresh(audit)
    rebuild_daily_routine(db, current_user.id)

    return {
        "corrected": True,
        "audit_event_id": audit.id,
        "message": "Medical correction saved with a permanent, non-destructive audit trail.",
    }
