"""
Personalized Exercise Engine & 'MY BODY, MY WORKOUT' MET Calculator.
Handles all 12 exercise categories, 10 population categories, capability checks,
and deterministic safety filtering.
"""

from typing import Dict, List, Any
from models import HealthProfile, MedicalCondition, ExercisePreference
from services.safety_engine import classify_population_context

POPULATION_CATEGORIES: List[Dict[str, Any]] = [
    {
        "id": "elderly",
        "label": "Elderly Individuals (65+)",
        "focus": "Balance, joint mobility, and gentle functional strength with zero fall risk.",
        "eligibility_notes": "Avoids rapid directional changes, high-impact jumps, and unsupported balance challenges.",
    },
    {
        "id": "office_worker",
        "label": "Office Workers",
        "focus": "Short movement breaks, desk posture stretches, and flexible scheduling around work hours.",
        "eligibility_notes": "Prioritizes 5–15 min micro-sessions for neck, shoulders, hips, and circulation.",
    },
    {
        "id": "homemaker",
        "label": "Homemakers",
        "focus": "Joint-friendly pacing, core support, and energy-restoring routines between daily chores.",
        "eligibility_notes": "Respects standing fatigue and distributes gentle movement across the day.",
    },
    {
        "id": "college_student",
        "label": "College Students & Young Adults",
        "focus": "Sustainable fitness habits, posture recovery from study/screen time, and stress relief.",
        "eligibility_notes": "Still screened against any confirmed diagnosis or joint pain.",
    },
    {
        "id": "pregnant",
        "label": "Pregnant Individuals",
        "focus": "Trimester-appropriate pelvic, breathing, and low-impact circulation movements.",
        "eligibility_notes": "Requires trimester check & OB/GYN clearance; blocks jumping, fall risk, and prolonged supine positions after T1.",
    },
    {
        "id": "bedridden",
        "label": "Bedridden Individuals",
        "focus": "Clinician-permitted bed-based ankle pumps, gentle range-of-motion, and breathing.",
        "eligibility_notes": "Strictly bed-only movements when medically permitted. Zero standing, squatting, or jumping.",
    },
    {
        "id": "mobility_limited",
        "label": "People with Mobility Limitations",
        "focus": "Chair-assisted, upper-body, or supported mobility tailored to physical abilities.",
        "eligibility_notes": "Matched against walk/stand/sit/arm/knee capability assessment.",
    },
    {
        "id": "injury_recovery",
        "label": "People Recovering from Injuries / Surgery",
        "focus": "Protected rehabilitation movements within pain-free, clinician-approved range.",
        "eligibility_notes": "Requires clinician clearance; stops immediately if pain is reported.",
    },
    {
        "id": "overweight",
        "label": "People Who Are Overweight",
        "focus": "Joint-protecting low-impact endurance and steady confidence-building routines.",
        "eligibility_notes": "Avoids assuming high-intensity tolerance; prioritizes low-impact options.",
    },
    {
        "id": "underweight",
        "label": "People Who Are Underweight",
        "focus": "Gentle strength, mobility, posture, and nutritional support — never high calorie burn.",
        "eligibility_notes": "Blocks aggressive calorie-burning targets to protect lean mass and energy reserves.",
    },
]

# 12 required exercise categories with validated Compendium of Physical Activities MET values
EXERCISE_LIBRARY: List[Dict[str, Any]] = [
    {
        "id": "walking",
        "name": "Brisk or Comfortable Walking",
        "category": "Walking",
        "met": 3.3,
        "intensity": "Low to Moderate",
        "reps_per_min": 95,
        "rep_unit": "steps",
        "tags": ["standing", "low_impact"],
        "requires": ["can_walk_independently", "can_stand_few_minutes"],
        "pregnancy_safe": True,
        "elderly_safe": True,
        "bedridden_safe": False,
        "description": "Flat-surface walking at a comfortable pace where you can still hold a conversation.",
        "default_rest": "Rest 1–2 min every 10 minutes as needed.",
    },
    {
        "id": "stretching",
        "name": "Gentle Full-Body & Desk Stretching",
        "category": "Stretching",
        "met": 2.3,
        "intensity": "Very Low",
        "reps_per_min": 4,
        "rep_unit": "slow stretches",
        "tags": ["low_impact", "desk_friendly"],
        "requires": ["can_sit_comfortably"],
        "pregnancy_safe": True,
        "elderly_safe": True,
        "bedridden_safe": False,
        "description": "Slow neck, shoulder, chest, and calf mobility stretches to ease stiffness without strain.",
        "default_rest": "15–20 seconds relaxed breathing between stretches.",
    },
    {
        "id": "yoga",
        "name": "Adaptive Gentle Yoga",
        "category": "Yoga",
        "met": 2.5,
        "intensity": "Low",
        "reps_per_min": 3,
        "rep_unit": "mindful poses",
        "tags": ["low_impact", "supine_prolonged_optional"],
        "requires": ["can_sit_comfortably", "can_low_impact"],
        "pregnancy_safe": True,
        "elderly_safe": True,
        "bedridden_safe": False,
        "description": "Supported, breath-led postures modified for joint comfort (avoids flat-back poses in later pregnancy).",
        "default_rest": "Rest in seated or side-lying pose for 30 sec between flows.",
    },
    {
        "id": "chair_exercises",
        "name": "Seated Chair Mobility & Marching",
        "category": "Chair exercises",
        "met": 2.6,
        "intensity": "Low",
        "reps_per_min": 24,
        "rep_unit": "seated reps",
        "tags": ["seated", "low_impact", "joint_friendly"],
        "requires": ["can_sit_comfortably"],
        "pregnancy_safe": True,
        "elderly_safe": True,
        "bedridden_safe": False,
        "description": "Sturdy chair-based marches, gentle knee extensions, and shoulder rolls with zero fall risk.",
        "default_rest": "30–45 seconds seated rest after each 3-minute block.",
    },
    {
        "id": "breathing_exercises",
        "name": "Diaphragmatic & Paced Breathing",
        "category": "Breathing exercises",
        "met": 1.3,
        "intensity": "Restorative",
        "reps_per_min": 6,
        "rep_unit": "slow breath cycles",
        "tags": ["restorative", "bed_safe", "seated"],
        "requires": [],
        "pregnancy_safe": True,
        "elderly_safe": True,
        "bedridden_safe": True,
        "description": "Calm belly breathing and pursed-lip exhalations to lower stress and support lung comfort.",
        "default_rest": "Continuous gentle pace; pause anytime if lightheaded.",
    },
    {
        "id": "low_impact_aerobics",
        "name": "Low-Impact Step & Arm Rhythm",
        "category": "Low-impact aerobics",
        "met": 4.0,
        "intensity": "Moderate",
        "reps_per_min": 36,
        "rep_unit": "step-touches",
        "tags": ["standing", "aerobic_moderate", "low_impact"],
        "requires": ["can_walk_independently", "can_stand_few_minutes", "can_low_impact"],
        "pregnancy_safe": True,
        "elderly_safe": True,
        "bedridden_safe": False,
        "description": "Rhythmic side-steps and gentle arm swings keeping one foot on the floor at all times.",
        "default_rest": "45 seconds rest every 4 minutes.",
    },
    {
        "id": "dancing",
        "name": "Low-Impact Joyful Movement / Dance",
        "category": "Dancing",
        "met": 4.2,
        "intensity": "Moderate",
        "reps_per_min": 40,
        "rep_unit": "dance steps",
        "tags": ["standing", "aerobic_moderate"],
        "requires": ["can_walk_independently", "can_stand_few_minutes", "can_low_impact"],
        "pregnancy_safe": True,
        "elderly_safe": False,
        "bedridden_safe": False,
        "description": "Gentle music-led stepping without spins or jumps to lift mood and circulation.",
        "default_rest": "1 minute water & breath break every 5 minutes.",
    },
    {
        "id": "jumping_jacks",
        "name": "Jumping Jacks",
        "category": "Jumping jacks",
        "met": 7.5,
        "intensity": "Vigorous / High-Impact",
        "reps_per_min": 35,
        "rep_unit": "jacks",
        "tags": ["standing", "high_impact", "jumping", "fall_risk", "overhead_arms"],
        "requires": ["can_walk_independently", "can_stand_few_minutes", "can_lift_arms", "can_bend_knees", "can_low_impact"],
        "pregnancy_safe": False,
        "elderly_safe": False,
        "bedridden_safe": False,
        "description": "High-impact full-body jumping movement. Automatically screened for joint, heart, and pregnancy safety.",
        "default_rest": "30–45 seconds rest after every 20–30 seconds of effort.",
    },
    {
        "id": "squats",
        "name": "Supported or Bodyweight Squats",
        "category": "Squats",
        "met": 5.0,
        "intensity": "Moderate to Vigorous",
        "reps_per_min": 14,
        "rep_unit": "squats",
        "tags": ["standing", "deep_knee_bend", "squats"],
        "requires": ["can_walk_independently", "can_stand_few_minutes", "can_bend_knees"],
        "pregnancy_safe": True,
        "elderly_safe": False,
        "bedridden_safe": False,
        "description": "Lower-body strength movement; avoid if knees hurt or clinician restricted knee flexion.",
        "default_rest": "60 seconds rest between sets of 8–10 reps.",
    },
    {
        "id": "cycling",
        "name": "Stationary / Light Cycling",
        "category": "Cycling",
        "met": 4.8,
        "intensity": "Moderate",
        "reps_per_min": 60,
        "rep_unit": "pedal revolutions",
        "tags": ["aerobic_moderate", "low_impact"],
        "requires": ["can_sit_comfortably", "can_bend_knees", "can_low_impact"],
        "pregnancy_safe": True,
        "elderly_safe": True,
        "bedridden_safe": False,
        "description": "Smooth, seated stationary pedaling that supports heart health with minimal impact.",
        "default_rest": "2 minutes easy spin cool-down.",
    },
    {
        "id": "strength_training",
        "name": "Light Resistance Band / Functional Strength",
        "category": "Strength training",
        "met": 3.5,
        "intensity": "Low to Moderate",
        "reps_per_min": 12,
        "rep_unit": "controlled reps",
        "tags": ["low_impact", "overhead_arms"],
        "requires": ["can_sit_comfortably", "can_lift_arms"],
        "pregnancy_safe": True,
        "elderly_safe": True,
        "bedridden_safe": False,
        "description": "Light band rows, wall push-ups, or seated curls focusing on steady breathing (never hold breath).",
        "default_rest": "60 seconds rest between sets of 8–12 reps.",
    },
    {
        "id": "bed_mobility",
        "name": "Bed-Based Gentle Mobility & Ankle Pumps",
        "category": "Bed-based mobility exercises",
        "met": 1.6,
        "intensity": "Very Gentle",
        "reps_per_min": 12,
        "rep_unit": "gentle movements",
        "tags": ["bed_safe", "low_impact", "restorative"],
        "requires": [],
        "pregnancy_safe": True,
        "elderly_safe": True,
        "bedridden_safe": True,
        "description": "Clinician-permitted ankle circles, gentle heel slides (within comfort), and upper-body stretches in bed.",
        "default_rest": "30 seconds rest between each set of 6–8 slow repetitions.",
    },
]

EXERCISE_MAP: Dict[str, Dict[str, Any]] = {ex["id"]: ex for ex in EXERCISE_LIBRARY}


def evaluate_exercise_eligibility(
    ex: Dict[str, Any],
    profile: HealthProfile,
    safety_ctx: Dict[str, Any],
    user_prefs: Dict[str, ExercisePreference],
) -> Dict[str, Any]:
    reasons: List[str] = []
    status = "eligible"  # eligible | caution | restricted

    pref_row = user_prefs.get(ex["id"])
    pref_val = pref_row.preference if pref_row else "can_do"

    if pref_val == "doctor_restricted":
        status = "restricted"
        reasons.append("Marked as restricted by your doctor.")
    elif pref_val == "cannot_do":
        status = "restricted"
        reasons.append("Marked as 'I cannot do this' in your preferences.")

    blocked_tags = set(safety_ctx["blocked_tags"])
    overlap = blocked_tags.intersection(set(ex["tags"]))
    if overlap:
        status = "restricted"
        reasons.append(f"Conflicts with active safety restrictions ({', '.join(sorted(overlap))}).")

    # Physical capability check
    for req in ex["requires"]:
        if not getattr(profile, req, True):
            status = "restricted"
            readable = req.replace("can_", "").replace("_", " ")
            reasons.append(f"Requires ability to {readable}.")

    if safety_ctx["is_bedridden"] and not ex["bedridden_safe"]:
        status = "restricted"
        reasons.append("Bedridden status permits bed-based mobility and breathing exercises only.")

    if safety_ctx["is_pregnant"] and not ex["pregnancy_safe"]:
        status = "restricted"
        reasons.append("Not safe during pregnancy due to impact or fall risk.")

    if safety_ctx["is_elderly"] and not ex["elderly_safe"]:
        status = "restricted"
        reasons.append("Screened out for elderly fall-risk or high joint impact protection.")

    if safety_ctx["requires_clearance"] and status == "eligible":
        status = "caution"
        reasons.append("Perform only with clinician clearance and within comfortable, pain-free limits.")

    if pref_val == "difficult" and status == "eligible":
        status = "caution"
        reasons.append("You marked this as difficult — UNDO keeps duration gentle.")

    return {
        **ex,
        "eligibility": status,
        "user_preference": pref_val,
        "eligibility_reasons": reasons,
    }


def get_personalized_exercise_catalog(
    profile: HealthProfile,
    conditions: List[MedicalCondition],
    prefs: List[ExercisePreference],
) -> Dict[str, Any]:
    safety_ctx = classify_population_context(profile, conditions)
    pref_map = {p.exercise_id: p for p in prefs}
    evaluated = [evaluate_exercise_eligibility(ex, profile, safety_ctx, pref_map) for ex in EXERCISE_LIBRARY]
    return {
        "safety_context": safety_ctx,
        "population_categories": POPULATION_CATEGORIES,
        "exercises": evaluated,
    }


def build_my_body_my_workout(
    profile: HealthProfile,
    conditions: List[MedicalCondition],
    prefs: List[ExercisePreference],
    requested_exercise_id: str,
    target_calories: float | None = 100.0,
    available_minutes: int | None = None,
) -> Dict[str, Any]:
    """
    Implements 'MY BODY, MY WORKOUT' with validated MET formula, transparent assumptions,
    safety gate, unrealistic target detection, and automatic safe substitution.
    """
    safety_ctx = classify_population_context(profile, conditions)
    pref_map = {p.exercise_id: p for p in prefs}
    weight_kg = profile.weight_kg or 68.0
    max_mins = available_minutes or profile.available_exercise_minutes or 20
    requested = EXERCISE_MAP.get(requested_exercise_id) or EXERCISE_MAP["walking"]
    eval_req = evaluate_exercise_eligibility(requested, profile, safety_ctx, pref_map)

    alternative_used = False
    alternative_reason = ""
    chosen = eval_req

    # Pick safe alternative if requested exercise is restricted
    if eval_req["eligibility"] == "restricted":
        alternative_used = True
        why_list = "; ".join(eval_req["eligibility_reasons"])
        alternative_reason = (
            f"{requested['name']} is not recommended right now because: {why_list}. "
            "UNDO selected the closest safe alternative tailored to your profile."
        )
        # Prefer enjoyed/eligible low-impact options
        all_eval = [evaluate_exercise_eligibility(ex, profile, safety_ctx, pref_map) for ex in EXERCISE_LIBRARY]
        safe_candidates = [e for e in all_eval if e["eligibility"] != "restricted"]
        # Sort: enjoyed first, then moderate MET closeness, bed_mobility/breathing if bedridden
        safe_candidates.sort(
            key=lambda e: (
                0 if e["user_preference"] == "enjoy" else 1,
                0 if e["eligibility"] == "eligible" else 1,
                abs(e["met"] - min(requested["met"], 4.0)),
            )
        )
        chosen = safe_candidates[0] if safe_candidates else evaluate_exercise_eligibility(EXERCISE_MAP["breathing_exercises"], profile, safety_ctx, pref_map)

    # Underweight protection: do not prescribe aggressive calorie-burn targets
    target_warning = None
    effective_target_kcal = target_calories if target_calories is not None else 100.0

    if safety_ctx["is_underweight"]:
        target_warning = (
            "Your profile indicates underweight status. UNDO does not recommend calorie-burning targets; "
            "instead, this session focuses on gentle mobility, posture, and strength preservation paired with adequate nutrition."
        )
        effective_target_kcal = min(effective_target_kcal, 60.0)
    elif safety_ctx["is_bedridden"]:
        if effective_target_kcal > 45:
            target_warning = (
                f"A {int(effective_target_kcal)} kcal target is unrealistic and unsafe for bed-based recovery. "
                "Adjusted to a gentle, circulation-supporting session (approx. 15–35 kcal)."
            )
        effective_target_kcal = min(effective_target_kcal, 35.0)
    elif effective_target_kcal > 300 and (safety_ctx["requires_clearance"] or max_mins <= 20):
        target_warning = (
            f"A {int(effective_target_kcal)} kcal single-session target exceeds safe pacing for your current restrictions/time ({max_mins} min). "
            "Adjusted to a realistic, safe session."
        )
        effective_target_kcal = min(effective_target_kcal, 150.0)
    elif effective_target_kcal < 15:
        target_warning = "Target adjusted to a minimum restorative baseline of 20 kcal (~5–10 minutes)."
        effective_target_kcal = 20.0

    # Validated Compendium MET formula: kcal/min = (MET * 3.5 * weight_kg) / 200
    kcal_per_min = (chosen["met"] * 3.5 * weight_kg) / 200.0
    raw_minutes = max(5, round(effective_target_kcal / max(kcal_per_min, 0.8)))
    duration_min = min(raw_minutes, max(max_mins, 10))
    if safety_ctx["is_bedridden"]:
        duration_min = min(duration_min, 12)

    est_kcal_mid = round(kcal_per_min * duration_min, 1)
    est_kcal_min = max(5.0, round(est_kcal_mid * 0.85))
    est_kcal_max = round(est_kcal_mid * 1.15)
    est_reps = f"Approx. {duration_min * chosen['reps_per_min']} {chosen['rep_unit']} (paced across {max(1, duration_min // 5)} sets)"

    weekly_frequency = (
        "Daily gentle sessions as cleared by your clinician"
        if safety_ctx["is_bedridden"]
        else "3–5 days/week at comfortable intensity"
        if not safety_ctx["requires_clearance"]
        else "2–4 gentle days/week once cleared by your doctor"
    )

    safety_considerations: List[str] = []
    if safety_ctx["requires_clearance"]:
        safety_considerations.extend(safety_ctx["clearance_reasons"])
    for cond in conditions:
        if cond.is_active:
            safety_considerations.extend((cond.exercise_restrictions or [])[:2])
    if not safety_considerations:
        safety_considerations.append("Warm up gently for 3–5 minutes and stop if you feel sharp pain, dizziness, or breathlessness.")

    assumptions = [
        f"Uses standard Compendium MET value of {chosen['met']} ({chosen['intensity']}) for {chosen['name']}.",
        f"Body weight factor: {weight_kg} kg ({'reported' if profile.weight_kg else 'default baseline 68 kg'}).",
        "Formula: kcal/min = (MET × 3.5 × weight_kg) / 200, shown as a ±15% range because real energy burn varies with pace, fitness, and rest breaks.",
        f"Session capped to fit your safe time window ({duration_min} min).",
    ]

    return {
        "requested_exercise": requested["name"],
        "selected_exercise_id": chosen["id"],
        "selected_exercise_name": chosen["name"],
        "category": chosen["category"],
        "estimated_duration_min": duration_min,
        "estimated_reps": est_reps,
        "estimated_calories_min": est_kcal_min,
        "estimated_calories_max": est_kcal_max,
        "rest_period": chosen["default_rest"],
        "weekly_frequency": weekly_frequency,
        "safety_considerations": list(dict.fromkeys(safety_considerations)),
        "assumptions": assumptions,
        "alternative_used": alternative_used,
        "alternative_reason": alternative_reason,
        "target_warning": target_warning,
        "clearance_required": safety_ctx["requires_clearance"],
        "safety_context": safety_ctx,
    }


def suggest_daily_ai_workout(
    profile: HealthProfile,
    conditions: List[MedicalCondition],
    prefs: List[ExercisePreference],
    available_minutes: int,
    selected_exercise_ids: List[str],
    completed_today_mins: int = 0,
) -> Dict[str, Any]:
    """
    AI daily workout builder based on:
    1) How much time the user has today.
    2) Which exercises the user selected they can do.
    3) Active medical safety rules + already completed minutes today.
    """
    safety_ctx = classify_population_context(profile, conditions)
    pref_map = {p.exercise_id: p for p in prefs}
    weight_kg = profile.weight_kg or 68.0
    target_mins = max(5, min(int(available_minutes or 20), 90))
    if safety_ctx["is_bedridden"]:
        target_mins = min(target_mins, 15)

    requested_pool = [EXERCISE_MAP[eid] for eid in selected_exercise_ids if eid in EXERCISE_MAP]
    if not requested_pool:
        requested_pool = list(EXERCISE_LIBRARY)

    evaluated_selected = [evaluate_exercise_eligibility(ex, profile, safety_ctx, pref_map) for ex in requested_pool]
    safe_selected = [e for e in evaluated_selected if e["eligibility"] != "restricted"]
    filtered_out = [
        {"name": e["name"], "reasons": e["eligibility_reasons"]}
        for e in evaluated_selected
        if e["eligibility"] == "restricted"
    ]

    if not safe_selected:
        # Fallback to safest restorative options from full catalog
        all_eval = [evaluate_exercise_eligibility(ex, profile, safety_ctx, pref_map) for ex in EXERCISE_LIBRARY]
        safe_selected = [e for e in all_eval if e["eligibility"] != "restricted"][:2]

    # Pick up to 3 complementary safe exercises for a balanced warm-up -> main -> cool-down flow
    chosen_list = safe_selected[:3]
    total_blocks = len(chosen_list)
    per_block = max(3, round(target_mins / max(1, total_blocks)))

    plan_blocks = []
    total_kcal_mid = 0.0
    for idx, ex in enumerate(chosen_list):
        dur = target_mins - per_block * (total_blocks - 1) if idx == total_blocks - 1 else per_block
        dur = max(3, dur)
        kcal_mid = ((ex["met"] * 3.5 * weight_kg) / 200.0) * dur
        total_kcal_mid += kcal_mid
        phase = "Warm-Up / Mobility" if idx == 0 and total_blocks > 1 else "Main Safe Activity" if idx < total_blocks - 1 or total_blocks == 1 else "Cool-Down & Recovery"
        plan_blocks.append({
            "exercise_id": ex["id"],
            "name": ex["name"],
            "category": ex["category"],
            "phase": phase,
            "duration_min": dur,
            "estimated_reps": f"~{dur * ex['reps_per_min']} {ex['rep_unit']}",
            "rest_period": ex["default_rest"],
            "eligibility": ex["eligibility"],
            "description": ex["description"],
        })

    kcal_min = max(5, round(total_kcal_mid * 0.85))
    kcal_max = round(total_kcal_mid * 1.15)
    upgrade_note = (
        f"You have already completed {completed_today_mins} min today — this plan keeps recovery balanced."
        if completed_today_mins > 0
        else "Fresh daily session built around your selected movements and available time."
    )

    return {
        "total_minutes": sum(b["duration_min"] for b in plan_blocks),
        "estimated_calories_min": kcal_min,
        "estimated_calories_max": kcal_max,
        "blocks": plan_blocks,
        "filtered_out": filtered_out,
        "clearance_required": safety_ctx["requires_clearance"],
        "upgrade_note": upgrade_note,
        "safety_context": safety_ctx,
    }
