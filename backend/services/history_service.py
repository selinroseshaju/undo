from typing import Any, Optional
from sqlalchemy.orm import Session
from models import HealthHistoryEvent, HealthProfile, ExercisePreference


def record_history(
    db: Session,
    user_id: int,
    category: str,
    field_path: str,
    previous_value: Any,
    new_value: Any,
    reason: str = "",
    actor: str = "user",
    is_clinical_record: bool = False,
    reversible: bool = True,
    verified_by_user: bool = True,
) -> HealthHistoryEvent:
    event = HealthHistoryEvent(
        user_id=user_id,
        actor=actor,
        category=category,
        field_path=field_path,
        previous_value=previous_value,
        new_value=new_value,
        reason=reason,
        is_clinical_record=is_clinical_record,
        reversible=reversible and (not is_clinical_record),
        undone=False,
        verified_by_user=verified_by_user,
    )
    db.add(event)
    return event


def undo_preference_event(db: Session, user_id: int, event_id: int) -> tuple[bool, str, Optional[HealthHistoryEvent]]:
    event = (
        db.query(HealthHistoryEvent)
        .filter(HealthHistoryEvent.id == event_id, HealthHistoryEvent.user_id == user_id)
        .first()
    )
    if not event:
        return False, "History record not found.", None
    if event.is_clinical_record or not event.reversible:
        return (
            False,
            "Clinical diagnoses, lab findings, and prescribed medications cannot be silently undone. "
            "Use 'Verified Medical Correction' to append an audited correction while preserving clinical history.",
            event,
        )
    if event.undone:
        return False, "This change has already been undone.", event

    profile = db.query(HealthProfile).filter(HealthProfile.user_id == user_id).first()
    if event.category in ("profile", "ability", "diet") and profile and hasattr(profile, event.field_path):
        current_val = getattr(profile, event.field_path)
        setattr(profile, event.field_path, event.previous_value)
        event.undone = True
        audit = record_history(
            db=db,
            user_id=user_id,
            category=event.category,
            field_path=event.field_path,
            previous_value=current_val,
            new_value=event.previous_value,
            reason=f"UNDO applied to event #{event.id} ({event.reason or 'user preference'})",
            actor="user",
            is_clinical_record=False,
            reversible=True,
        )
        db.commit()
        return True, f"Reverted '{event.field_path}' to previous value.", audit

    if event.category == "exercise_pref":
        # field_path format: exercise_pref:<exercise_id>
        ex_id = event.field_path.split(":", 1)[-1]
        pref = (
            db.query(ExercisePreference)
            .filter(ExercisePreference.user_id == user_id, ExercisePreference.exercise_id == ex_id)
            .first()
        )
        if pref and isinstance(event.previous_value, dict):
            prev_pref = event.previous_value.get("preference", "can_do")
            cur_pref = pref.preference
            pref.preference = prev_pref
            event.undone = True
            audit = record_history(
                db=db,
                user_id=user_id,
                category="exercise_pref",
                field_path=event.field_path,
                previous_value={"preference": cur_pref},
                new_value={"preference": prev_pref},
                reason=f"UNDO applied to exercise preference #{event.id}",
                actor="user",
                is_clinical_record=False,
                reversible=True,
            )
            db.commit()
            return True, f"Reverted exercise preference for '{ex_id}'.", audit

    return False, "This history entry is logged for audit but does not support automatic rollback.", event
