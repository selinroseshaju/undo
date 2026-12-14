"""
Medical Document OCR & Structured Extraction Service for UNDO.
Supports PDF text extraction (via pypdf), client-supplied OCR text (from Tesseract.js),
optional external LLM extraction (Gemini/OpenAI ONLY when user consent + API key are present),
and a deterministic clinical regex/NLP fallback parser clearly labeled as Local Clinical Parser.
"""

import io
import json
import re
from typing import Dict, List, Any, Optional
import httpx
from pypdf import PdfReader

from config import settings
from models import HealthProfile
from services.medical_kb import MEDICAL_CONDITIONS_KB, MEDICAL_GLOSSARY


def extract_text_from_pdf_bytes(file_bytes: bytes) -> str:
    try:
        reader = PdfReader(io.BytesIO(file_bytes))
        pages = []
        for page in reader.pages:
            txt = page.extract_text() or ""
            if txt.strip():
                pages.append(txt.strip())
        return "\n\n".join(pages)
    except Exception:
        return ""


def _local_clinical_extract(raw_text: str, document_kind: str) -> Dict[str, Any]:
    text = (raw_text or "").strip()
    lower = text.lower()

    detected_conditions: List[Dict[str, Any]] = []
    for key, info in MEDICAL_CONDITIONS_KB.items():
        if any(alias in lower for alias in info["aliases"]):
            detected_conditions.append({
                "key": key,
                "name": info["name"],
                "plain_explanation": info["plain_explanation"],
                "possible_exercise_restrictions": info["possible_exercise_restrictions"],
                "dietary_considerations": info["dietary_considerations"],
                "doctor_questions": info["doctor_questions"],
                "source": info["source"],
            })

    # Detect common medications
    med_patterns = [
        (r"metformin\s*(\d+\s*mg)?", "Metformin", "Twice daily after meals"),
        (r"amlodipine\s*(\d+\s*mg)?", "Amlodipine", "Once daily"),
        (r"losartan\s*(\d+\s*mg)?", "Losartan", "Once daily"),
        (r"levothyroxine\s*(\d+\s*mcg|\d+\s*mg)?", "Levothyroxine", "Once daily before breakfast"),
        (r"atorvastatin\s*(\d+\s*mg)?", "Atorvastatin", "Once daily at bedtime"),
        (r"salbutamol|albuterol", "Salbutamol Inhaler", "As directed / PRN"),
        (r"prenatal\s*vitamin|folic\s*acid\s*(\d+\s*mg|\d+\s*mcg)?", "Prenatal Vitamin / Folic Acid", "Once daily"),
        (r"iron\s*(tablet|supplement)?\s*(\d+\s*mg)?", "Iron Supplement", "Once daily as prescribed"),
        (r"paracetamol|acetaminophen\s*(\d+\s*mg)?", "Paracetamol", "As prescribed by clinician"),
        (r"calcium\s*(\d+\s*mg)?", "Calcium + Vitamin D", "Once daily after meal"),
    ]
    medications: List[Dict[str, str]] = []
    for pat, name, default_freq in med_patterns:
        m = re.search(pat, lower)
        if m:
            dosage = m.group(1).strip() if m.lastindex and m.group(1) else "As written on prescription"
            medications.append({
                "medication_name": name,
                "dosage": dosage,
                "frequency": default_freq,
                "instructions": "Follow exact doctor prescription; verify dosage from original sheet.",
            })

    # Extract lab / vitals findings
    findings: List[str] = []
    hba1c = re.search(r"hba1c[:\s]*(\d+\.?\d*)\s*%?", lower)
    if hba1c:
        findings.append(f"HbA1c recorded at {hba1c.group(1)}% (3-month average blood sugar indicator).")
    bp = re.search(r"(?:bp|blood pressure)[:\s]*(\d{2,3}\s*/\s*\d{2,3})", lower)
    if bp:
        findings.append(f"Blood Pressure recorded at {bp.group(1).replace(' ', '')} mmHg.")
    fbs = re.search(r"(?:fasting|fbs|glucose)[:\s]*(\d{2,3})\s*(?:mg/dl)?", lower)
    if fbs:
        findings.append(f"Fasting Blood Glucose recorded at {fbs.group(1)} mg/dL.")
    hb = re.search(r"(?:hemoglobin|hb)[:\s]*(\d+\.?\d*)\s*(?:g/dl)?", lower)
    if hb:
        findings.append(f"Hemoglobin recorded at {hb.group(1)} g/dL.")

    # Extract restrictions / instructions sentences
    restrictions_found: List[str] = []
    for line in re.split(r"[\n\.;]+", text):
        ll = line.lower()
        if any(kw in ll for kw in ["avoid", "restrict", "no jumping", "bed rest", "no heavy", "limit", "clearance", "do not", "pelvic rest"]):
            cleaned = line.strip()
            if len(cleaned) > 6:
                restrictions_found.append(cleaned)

    # Terminology glossary matches
    glossary_hits = [
        {"term": term, "simple_meaning": meaning}
        for term, meaning in MEDICAL_GLOSSARY.items()
        if term.lower() in lower
    ]

    # Missing / unclear checks
    missing_or_unclear: List[str] = []
    if document_kind == "lab_report":
        missing_or_unclear.append("Laboratory reports alone are NOT a confirmed clinical diagnosis — a physician must interpret values in context.")
    if not text or len(text) < 25:
        missing_or_unclear.append("Very little readable text was extracted from this file. Please review or type your condition manually if image quality was low.")
    if not detected_conditions:
        missing_or_unclear.append("No specific standard diagnosis name was clearly matched. Please verify or enter your doctor-confirmed condition manually.")
    if not medications and document_kind == "prescription":
        missing_or_unclear.append("Medication names or dosages were unclear; please confirm them directly from your paper prescription.")

    primary = detected_conditions[0] if detected_conditions else None
    all_ex_restrictions = list(dict.fromkeys(
        restrictions_found + (primary["possible_exercise_restrictions"] if primary else [])
    ))
    all_diet_notes = primary["dietary_considerations"] if primary else [
        "Discuss tailored nutrition goals with your physician or registered dietitian."
    ]
    doctor_qs = primary["doctor_questions"] if primary else [
        "Could you confirm the exact diagnosis name and safe activity level based on this report?"
    ]

    is_confirmed_doc = document_kind in ("diagnosis_sheet", "discharge_summary") and bool(primary)
    return {
        "detected_condition": primary["name"] if primary else "Unconfirmed / Needs Review",
        "detected_condition_key": primary["key"] if primary else "",
        "all_detected_conditions": [c["name"] for c in detected_conditions],
        "diagnosis_certainty": "needs_user_confirmation" if is_confirmed_doc else "unclear_or_lab_only",
        "plain_english_summary": (
            primary["plain_explanation"]
            if primary
            else "UNDO extracted text from your document, but a confirmed medical diagnosis could not be automatically verified. Please review and confirm with your clinician."
        ),
        "extracted_findings": findings or (["Document text captured for user review."] if text else []),
        "medications": medications,
        "possible_exercise_restrictions": all_ex_restrictions,
        "dietary_considerations": all_diet_notes,
        "doctor_questions": doctor_qs,
        "terminology_explained": glossary_hits,
        "missing_or_unclear": missing_or_unclear,
        "source_reference": primary["source"] if primary else "Clinical Document Review Required",
        "extraction_mode": "local_clinical_parser",
    }


async def _llm_extract_if_authorized(
    raw_text: str,
    document_kind: str,
    profile: Optional[HealthProfile],
) -> Optional[Dict[str, Any]]:
    if not profile or not profile.allow_external_ai_for_docs:
        return None
    gemini_key = profile.custom_gemini_key or settings.gemini_api_key
    openai_key = profile.custom_openai_key or settings.openai_api_key
    pref = profile.ai_provider_preference or "auto"

    if pref == "demo_local":
        return None
    if not raw_text.strip():
        return None

    system_prompt = (
        "You are UNDO's medical document extraction assistant. Extract structured facts ONLY from the supplied text. "
        "NEVER invent diagnoses. If the document is a lab report or unclear, mark diagnosis_certainty as 'unclear_or_lab_only'. "
        "Explain medical terminology in plain English. Return strict JSON with keys: "
        "detected_condition, all_detected_conditions (list), diagnosis_certainty, plain_english_summary, "
        "extracted_findings (list), medications (list of {medication_name, dosage, frequency, instructions}), "
        "possible_exercise_restrictions (list), dietary_considerations (list), doctor_questions (list), "
        "terminology_explained (list of {term, simple_meaning}), missing_or_unclear (list)."
    )
    user_prompt = f"Document kind: {document_kind}\n\nExtracted OCR/PDF text:\n{raw_text[:8000]}"

    try:
        if openai_key and pref in ("auto", "openai"):
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {openai_key}"},
                    json={
                        "model": "gpt-4o-mini",
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.1,
                    },
                )
                if resp.status_code == 200:
                    data = json.loads(resp.json()["choices"][0]["message"]["content"])
                    data["extraction_mode"] = "openai_llm_with_safety_validation"
                    return data

        if gemini_key and pref in ("auto", "gemini"):
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={gemini_key}",
                    json={
                        "contents": [{"parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}],
                        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.1},
                    },
                )
                if resp.status_code == 200:
                    txt = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
                    data = json.loads(txt)
                    data["extraction_mode"] = "gemini_llm_with_safety_validation"
                    return data
    except Exception:
        return None
    return None


async def analyze_uploaded_document(
    raw_text: str,
    document_kind: str,
    profile: Optional[HealthProfile],
) -> Dict[str, Any]:
    local_result = _local_clinical_extract(raw_text, document_kind)
    llm_result = await _llm_extract_if_authorized(raw_text, document_kind, profile)
    if llm_result:
        # Merge safety guardrails: lab reports never become confirmed diagnoses automatically
        if document_kind == "lab_report":
            llm_result["diagnosis_certainty"] = "unclear_or_lab_only"
            missing = llm_result.get("missing_or_unclear", [])
            note = "Laboratory results require physician interpretation before confirming a diagnosis."
            if note not in missing:
                missing.insert(0, note)
            llm_result["missing_or_unclear"] = missing
        if not llm_result.get("detected_condition_key"):
            llm_result["detected_condition_key"] = local_result.get("detected_condition_key", "")
        return llm_result
    return local_result
