"""
Deterministic Clinical Safety Engine for UNDO.
Runs independently of any LLM so language models can never bypass clinical guardrails.
"""

from typing import Dict, List, Any, Tuple
from models import HealthProfile, MedicalCondition


EMERGENCY_PATTERNS = [
    ("chest pain", "Severe or unexplained chest pain / tightness"),
    ("chest tightness", "Chest tightness or pressure"),
    ("difficulty breathing", "Sudden or severe difficulty breathing"),
    ("can't breathe", "Severe shortness of breath"),
    ("cannot breathe", "Severe shortness of breath"),
    ("shortness of breath at rest", "Shortness of breath at rest"),
    ("fainted", "Fainting or loss of consciousness"),
    ("fainting", "Fainting or loss of consciousness"),
    ("passed out", "Loss of consciousness"),
    ("unconscious", "Unresponsiveness"),
    ("severe bleeding", "Heavy or uncontrolled bleeding"),
    ("vaginal bleeding", "Bleeding during pregnancy"),
    ("reduced fetal movement", "Reduced baby movement during pregnancy"),
    ("stroke", "Possible stroke symptoms"),
    ("slurred speech", "Sudden slurred speech or facial droop"),
    ("one side weak", "Sudden one-sided weakness or numbness"),
    ("suicidal", "Mental health crisis / thoughts of self-harm"),
    ("kill myself", "Mental health crisis / thoughts of self-harm"),
    ("hurt myself", "Mental health crisis / thoughts of self-harm"),
    ("anaphylaxis", "Severe allergic reaction"),
    ("throat swelling", "Possible airway swelling / allergic emergency"),
]


def detect_emergency(text: str) -> Tuple[bool, List[str]]:
    lower = (text or "").lower()
    matched = [label for phrase, label in EMERGENCY_PATTERNS if phrase in lower]
    return (len(matched) > 0, matched)


def emergency_response_message(matched_flags: List[str]) -> str:
    flags_str = ", ".join(matched_flags)
    return (
        f"IMPORTANT SAFETY ALERT: You mentioned symptoms that may need urgent medical attention ({flags_str}).\n\n"
        "UNDO cannot evaluate or manage medical emergencies through chat. "
        "Please contact your local emergency services (e.g., 911 / 112 / 108) or go to the nearest emergency department immediately, "
        "or reach out to a clinician right away. If you are experiencing thoughts of self-harm, please call your local crisis helpline immediately."
    )


def compute_bmi(height_cm: float | None, weight_kg: float | None) -> float | None:
    if not height_cm or not weight_kg or height_cm <= 0 or weight_kg <= 0:
        return None
    h_m = height_cm / 100.0
    return round(weight_kg / (h_m * h_m), 1)


def classify_population_context(profile: HealthProfile, conditions: List[MedicalCondition]) -> Dict[str, Any]:
    """
    Combines user category, physical capabilities, pregnancy, age, and medical conditions
    into deterministic safety flags and clinician clearance requirements.
    """
    active_keys = {c.normalized_key for c in conditions if c.is_active and c.normalized_key}
    active_names_lower = " ".join(c.name.lower() for c in conditions if c.is_active)
    limitations = set(x.lower() for x in (profile.mobility_limitations or []))

    is_pregnant = (
        profile.pregnancy_status in ("trimester_1", "trimester_2", "trimester_3")
        or profile.population_category == "pregnant"
        or "pregnancy" in active_keys
        or "gestational_diabetes" in active_keys
    )
    is_bedridden = (
        profile.population_category == "bedridden"
        or profile.activity_level == "bedbound"
        or (not profile.can_stand_few_minutes and not profile.can_walk_independently and not profile.can_sit_comfortably)
    )
    is_elderly = profile.population_category == "elderly" or (profile.age is not None and profile.age >= 65)
    is_post_op = (
        profile.population_category == "injury_recovery"
        or "post_op_recovery" in active_keys
        or "surgery" in active_names_lower
        or "fracture" in active_names_lower
    )
    is_underweight = profile.population_category == "underweight"
    bmi = compute_bmi(profile.height_cm, profile.weight_kg)
    if bmi is not None and bmi < 18.5 and profile.population_category not in ("pregnant", "bedridden"):
        is_underweight = True

    has_knee_issue = (
        not profile.can_bend_knees
        or "knee_pain" in limitations
        or "knee" in " ".join(limitations)
        or "knee_osteoarthritis" in active_keys
        or "knee" in active_names_lower
    )
    has_back_issue = (
        "lower_back_pain" in active_keys
        or "back" in " ".join(limitations)
        or "spine" in " ".join(limitations)
        or "back" in active_names_lower
    )
    has_cardiac = "cardiac_condition" in active_keys or "heart" in active_names_lower

    requires_clearance = False
    clearance_reasons: List[str] = []

    if profile.doctor_restricted_activity or profile.doctor_clearance_status == "needs_clearance":
        requires_clearance = True
        clearance_reasons.append("Doctor-defined activity restrictions are active.")
    if is_bedridden:
        requires_clearance = True
        clearance_reasons.append("Bedridden status requires clinician permission even for bed-based mobility.")
    if is_pregnant:
        requires_clearance = True
        clearance_reasons.append("Pregnancy requires obstetric provider guidance for exercise intensity and restrictions.")
    if has_cardiac:
        requires_clearance = True
        clearance_reasons.append("Cardiovascular conditions require physician clearance before starting or changing workouts.")
    if is_post_op:
        requires_clearance = True
        clearance_reasons.append("Post-operative or injury recovery requires surgeon/physiotherapist clearance.")
    if profile.pain_during_exercise:
        requires_clearance = True
        clearance_reasons.append("Pain during exercise was reported — medical assessment is advised before strenuous movement.")

    # Determine blocked exercise attributes
    blocked_tags: set[str] = set()
    if is_bedridden:
        blocked_tags.update(["standing", "high_impact", "jumping", "squats", "balance_risk", "cycling"])
    if is_pregnant:
        blocked_tags.update(["high_impact", "jumping", "fall_risk"])
        if profile.pregnancy_status in ("trimester_2", "trimester_3"):
            blocked_tags.add("supine_prolonged")
    if has_knee_issue:
        blocked_tags.update(["high_impact", "jumping", "deep_knee_bend", "squats"])
    if has_back_issue:
        blocked_tags.update(["high_impact", "jumping", "heavy_spinal_load"])
    if is_elderly or not profile.can_walk_independently or not profile.can_stand_few_minutes:
        blocked_tags.update(["high_impact", "jumping", "fall_risk"])
    if not profile.can_stand_few_minutes:
        blocked_tags.add("standing")
    if not profile.can_lift_arms:
        blocked_tags.add("overhead_arms")
    if not profile.can_low_impact:
        blocked_tags.add("aerobic_moderate")
    if has_cardiac or "hypertension" in active_keys:
        blocked_tags.add("high_impact")
        blocked_tags.add("heavy_straining")

    return {
        "bmi": bmi,
        "is_pregnant": is_pregnant,
        "is_bedridden": is_bedridden,
        "is_elderly": is_elderly,
        "is_post_op": is_post_op,
        "is_underweight": is_underweight,
        "has_knee_issue": has_knee_issue,
        "has_back_issue": has_back_issue,
        "has_cardiac": has_cardiac,
        "requires_clearance": requires_clearance,
        "clearance_reasons": clearance_reasons,
        "blocked_tags": sorted(blocked_tags),
        "active_condition_keys": sorted(active_keys),
    }
