import uuid
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from config import UPLOAD_DIR
from database import get_db
from models import User, HealthProfile, MedicalCondition, UploadedDocument, MedicationReminder
from schemas import ManualConditionRequest, ConfirmDocumentConditionRequest
from security import get_current_user
from services.medical_kb import MEDICAL_CONDITIONS_KB, search_conditions, match_condition_key
from services.document_service import extract_text_from_pdf_bytes, analyze_uploaded_document
from services.history_service import record_history
from services.adaptive_engine import rebuild_daily_routine

router = APIRouter(prefix="/api/diagnosis", tags=["diagnosis"])


@router.get("/search")
def search_medical_conditions(q: str = ""):
    return {"results": search_conditions(q)}


@router.get("/conditions")
def list_user_conditions(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(MedicalCondition)
        .filter(MedicalCondition.user_id == current_user.id)
        .order_by(MedicalCondition.created_at.desc())
        .all()
    )
    docs = (
        db.query(UploadedDocument)
        .filter(UploadedDocument.user_id == current_user.id)
        .order_by(UploadedDocument.created_at.desc())
        .all()
    )
    return {
        "conditions": [
            {
                "id": c.id,
                "name": c.name,
                "normalized_key": c.normalized_key,
                "status": c.status,
                "severity": c.severity,
                "diagnosed_by": c.diagnosed_by,
                "diagnosis_date": c.diagnosis_date,
                "symptoms": c.symptoms or [],
                "extracted_findings": c.extracted_findings or [],
                "exercise_restrictions": c.exercise_restrictions or [],
                "dietary_considerations": c.dietary_considerations or [],
                "doctor_questions": c.doctor_questions or [],
                "plain_explanation": c.plain_explanation,
                "confirmed_by_user": c.confirmed_by_user,
                "is_active": c.is_active,
                "created_at": c.created_at.isoformat() if c.created_at else None,
            }
            for c in rows
        ],
        "documents": [
            {
                "id": d.id,
                "filename": d.filename,
                "file_type": d.file_type,
                "document_kind": d.document_kind,
                "extraction_mode": d.extraction_mode,
                "extracted_json": d.extracted_json,
                "status": d.status,
                "created_at": d.created_at.isoformat() if d.created_at else None,
            }
            for d in docs
        ],
    }


@router.post("/upload")
async def upload_medical_document(
    file: Optional[UploadFile] = File(None),
    document_kind: str = Form("diagnosis_sheet"),
    ocr_text: str = Form(""),
    sample_title: str = Form(""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Accepts PDF/JPG/PNG uploads (or sample document text for demo mode) + client OCR text,
    runs structured extraction, and returns findings for explicit user confirmation.
    """
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == current_user.id).first()
    extracted_raw = (ocr_text or "").strip()
    filename = sample_title or "sample_diagnosis_sheet.txt"
    file_type = "text/plain"
    stored_path = ""

    if file is not None:
        filename = file.filename or "uploaded_report"
        file_type = file.content_type or "application/octet-stream"
        ext = Path(filename).suffix.lower()
        if ext not in (".pdf", ".jpg", ".jpeg", ".png", ".txt"):
            raise HTTPException(status_code=400, detail="Supported formats: PDF, JPG, PNG.")
        content = await file.read()
        if len(content) > 12 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File size exceeds 12 MB limit.")

        user_dir = UPLOAD_DIR / f"user_{current_user.id}"
        user_dir.mkdir(parents=True, exist_ok=True)
        safe_name = f"{uuid.uuid4().hex}{ext}"
        dest = user_dir / safe_name
        dest.write_bytes(content)
        stored_path = str(dest)

        if ext == ".pdf":
            pdf_text = extract_text_from_pdf_bytes(content)
            if pdf_text:
                extracted_raw = f"{pdf_text}\n{extracted_raw}".strip()
        elif ext == ".txt":
            extracted_raw = content.decode("utf-8", errors="ignore")

    extracted_struct = await analyze_uploaded_document(extracted_raw, document_kind, profile)

    doc = UploadedDocument(
        user_id=current_user.id,
        filename=filename,
        file_type=file_type,
        document_kind=document_kind,
        stored_path=stored_path,
        raw_ocr_text=extracted_raw,
        extraction_mode=extracted_struct.get("extraction_mode", "local_clinical_parser"),
        extracted_json=extracted_struct,
        status="pending_confirmation",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    return {
        "document_id": doc.id,
        "filename": doc.filename,
        "document_kind": doc.document_kind,
        "raw_ocr_text": doc.raw_ocr_text,
        "extraction_mode": doc.extraction_mode,
        "extracted": extracted_struct,
    }


@router.post("/confirm-document")
def confirm_document_condition(
    req: ConfirmDocumentConditionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(UploadedDocument).filter(
        UploadedDocument.id == req.document_id, UploadedDocument.user_id == current_user.id
    ).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Uploaded document not found.")

    extracted = doc.extracted_json or {}
    key = match_condition_key(req.condition_name) or extracted.get("detected_condition_key", "")
    kb = MEDICAL_CONDITIONS_KB.get(key, {})

    # Lab reports must not be saved as confirmed_diagnosis automatically unless user explicitly sets doctor-confirmed
    final_status = req.status
    if doc.document_kind == "lab_report" and req.status == "confirmed_diagnosis" and not req.diagnosed_by.strip():
        final_status = "unclear_lab_finding"

    cond = MedicalCondition(
        user_id=current_user.id,
        name=req.condition_name.strip(),
        normalized_key=key,
        status=final_status,
        severity="moderate",
        diagnosed_by=req.diagnosed_by.strip() or "Confirmed from uploaded medical document",
        extracted_findings=extracted.get("extracted_findings", []),
        exercise_restrictions=req.confirmed_restrictions or extracted.get("possible_exercise_restrictions") or kb.get("possible_exercise_restrictions", []),
        dietary_considerations=extracted.get("dietary_considerations") or kb.get("dietary_considerations", []),
        doctor_questions=extracted.get("doctor_questions") or kb.get("doctor_questions", []),
        plain_explanation=extracted.get("plain_english_summary") or kb.get("plain_explanation", "Condition recorded for personalized safety screening."),
        source_document_id=doc.id,
        confirmed_by_user=True,
        is_active=True,
    )
    db.add(cond)
    doc.status = "confirmed"

    # Optionally save extracted prescription medications as clinician-locked reminders
    added_meds = []
    for m in req.selected_medications:
        med_name = (m.get("medication_name") or "").strip()
        if not med_name:
            continue
        med = MedicationReminder(
            user_id=current_user.id,
            medication_name=med_name,
            dosage=m.get("dosage", "As prescribed"),
            frequency=m.get("frequency", "Once daily"),
            scheduled_times=["08:00"] if "once" in (m.get("frequency", "").lower()) else ["08:00", "20:00"],
            instructions=m.get("instructions", "Follow original prescription strictly."),
            prescribed_by=req.diagnosed_by.strip() or "From uploaded prescription",
            source_document_id=doc.id,
            taken_today={"08:00": False},
            is_active=True,
        )
        db.add(med)
        added_meds.append(med_name)

    record_history(
        db=db,
        user_id=current_user.id,
        category="medical_condition",
        field_path="confirmed_from_document",
        previous_value=None,
        new_value={"condition": cond.name, "status": cond.status, "document_id": doc.id},
        reason=f"User reviewed and confirmed extracted data from '{doc.filename}'",
        actor="user",
        is_clinical_record=True,
        reversible=False,
    )
    db.commit()
    rebuild_daily_routine(db, current_user.id)

    return {
        "condition_id": cond.id,
        "status": cond.status,
        "added_medications": added_meds,
        "message": "Medical information confirmed and daily plan reassessed.",
    }


@router.post("/manual")
def add_manual_condition(
    req: ManualConditionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    key = match_condition_key(req.condition_name) or ""
    kb = MEDICAL_CONDITIONS_KB.get(key, {})

    plain_explanation = kb.get("plain_explanation") or (
        f"You recorded '{req.condition_name}'. "
        + (
            "Because this is marked as a self-reported or suspected condition rather than a doctor-confirmed diagnosis, "
            "UNDO strongly recommends consulting a qualified physician for proper evaluation."
            if req.status != "confirmed_diagnosis"
            else "UNDO will apply conservative safety checks and adapt your food and activity suggestions around this condition."
        )
    )

    cond = MedicalCondition(
        user_id=current_user.id,
        name=req.condition_name.strip(),
        normalized_key=key,
        status=req.status,
        severity=req.severity,
        diagnosed_by=req.diagnosed_by.strip(),
        diagnosis_date=req.diagnosis_date.strip(),
        symptoms=req.symptoms,
        extracted_findings=[f"Symptoms noted separately: {', '.join(req.symptoms)}"] if req.symptoms else [],
        exercise_restrictions=kb.get("possible_exercise_restrictions", [
            "Consult your doctor on safe intensity and movement limits for this condition."
        ]),
        dietary_considerations=kb.get("dietary_considerations", [
            "Follow balanced whole-food nutrition and verify specific restrictions with your clinician."
        ]),
        doctor_questions=kb.get("doctor_questions", [
            f"What safe daily movement and dietary guidelines apply to {req.condition_name}?"
        ]),
        plain_explanation=plain_explanation,
        confirmed_by_user=True,
        is_active=True,
    )
    db.add(cond)
    record_history(
        db=db,
        user_id=current_user.id,
        category="medical_condition",
        field_path="manual_condition_entry",
        previous_value=None,
        new_value={"condition": cond.name, "status": cond.status},
        reason="Manual condition entry",
        actor="user",
        is_clinical_record=(req.status == "confirmed_diagnosis"),
        reversible=False,
    )
    db.commit()
    db.refresh(cond)
    rebuild_daily_routine(db, current_user.id)

    return {
        "id": cond.id,
        "name": cond.name,
        "status": cond.status,
        "plain_explanation": cond.plain_explanation,
        "exercise_restrictions": cond.exercise_restrictions,
        "dietary_considerations": cond.dietary_considerations,
        "doctor_questions": cond.doctor_questions,
        "source": kb.get("source", "General Clinical Safety Guidance (non-diagnostic)"),
    }
