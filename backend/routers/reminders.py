from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import User, DoctorAppointment, MedicationReminder
from schemas import (
    AppointmentCreateRequest,
    AppointmentUpdateRequest,
    MedicationCreateRequest,
    MedicationToggleRequest,
)
from security import get_current_user
from services.adaptive_engine import rebuild_daily_routine

router = APIRouter(prefix="/api/reminders", tags=["reminders"])


@router.get("/appointments")
def list_appointments(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(DoctorAppointment)
        .filter(DoctorAppointment.user_id == current_user.id)
        .order_by(DoctorAppointment.appointment_date.asc())
        .all()
    )
    return {
        "appointments": [
            {
                "id": a.id,
                "doctor_name": a.doctor_name,
                "specialty": a.specialty,
                "hospital_name": a.hospital_name,
                "contact_phone": a.contact_phone,
                "appointment_date": a.appointment_date,
                "appointment_time": a.appointment_time,
                "follow_up_date": a.follow_up_date,
                "notes": a.notes,
                "reminder_enabled": a.reminder_enabled,
                "status": a.status,
            }
            for a in rows
        ]
    }


@router.post("/appointments")
def create_appointment(
    req: AppointmentCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    today_str = date.today().isoformat()
    initial_status = "completed" if req.appointment_date < today_str else "upcoming"
    appt = DoctorAppointment(
        user_id=current_user.id,
        doctor_name=req.doctor_name.strip(),
        specialty=req.specialty.strip(),
        hospital_name=req.hospital_name.strip(),
        contact_phone=req.contact_phone.strip(),
        appointment_date=req.appointment_date,
        appointment_time=req.appointment_time,
        follow_up_date=req.follow_up_date,
        notes=req.notes,
        reminder_enabled=req.reminder_enabled,
        status=initial_status,
    )
    db.add(appt)
    db.commit()
    db.refresh(appt)
    return {"id": appt.id, "status": appt.status, "appointment_date": appt.appointment_date}


@router.patch("/appointments/{appt_id}")
def update_appointment(
    appt_id: int,
    req: AppointmentUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appt = db.query(DoctorAppointment).filter(
        DoctorAppointment.id == appt_id, DoctorAppointment.user_id == current_user.id
    ).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    for k, v in req.model_dump(exclude_unset=True).items():
        setattr(appt, k, v)
    db.commit()
    return {"updated": True, "id": appt.id, "status": appt.status}


@router.get("/medications")
def list_medications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(MedicationReminder)
        .filter(MedicationReminder.user_id == current_user.id, MedicationReminder.is_active == True)
        .order_by(MedicationReminder.created_at.desc())
        .all()
    )
    return {
        "medications": [
            {
                "id": m.id,
                "medication_name": m.medication_name,
                "dosage": m.dosage,
                "frequency": m.frequency,
                "scheduled_times": m.scheduled_times or [],
                "instructions": m.instructions,
                "prescribed_by": m.prescribed_by,
                "start_date": m.start_date,
                "end_date": m.end_date,
                "taken_today": m.taken_today or {},
                "clinician_locked_note": "Follows your prescription. UNDO never alters prescribed doses or timings.",
            }
            for m in rows
        ]
    }


@router.post("/medications")
def create_medication(
    req: MedicationCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    times = req.scheduled_times or ["08:00"]
    med = MedicationReminder(
        user_id=current_user.id,
        medication_name=req.medication_name.strip(),
        dosage=req.dosage.strip(),
        frequency=req.frequency.strip(),
        scheduled_times=times,
        instructions=req.instructions.strip(),
        prescribed_by=req.prescribed_by.strip(),
        start_date=req.start_date or date.today().isoformat(),
        end_date=req.end_date,
        taken_today={t: False for t in times},
        is_active=True,
    )
    db.add(med)
    db.commit()
    db.refresh(med)
    rebuild_daily_routine(db, current_user.id)
    return {"id": med.id, "medication_name": med.medication_name}


@router.post("/medications/{med_id}/toggle")
def toggle_medication_taken(
    med_id: int,
    req: MedicationToggleRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    med = db.query(MedicationReminder).filter(
        MedicationReminder.id == med_id, MedicationReminder.user_id == current_user.id
    ).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medication reminder not found.")
    taken_map = dict(med.taken_today or {})
    taken_map[req.time_slot] = req.taken
    med.taken_today = taken_map
    db.commit()
    return {"id": med.id, "taken_today": med.taken_today}
