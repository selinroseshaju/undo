"""
Seeds 5 distinct synthetic demonstration patient profiles for Hackathon Demo Mode,
plus sample diagnosis report texts for the 10-step guided workflow.
"""

from datetime import date, timedelta
from sqlalchemy.orm import Session

from models import (
    User,
    HealthProfile,
    MedicalCondition,
    ExercisePreference,
    DoctorAppointment,
    MedicationReminder,
    HealthHistoryEvent,
)
from security import hash_password
from services.adaptive_engine import rebuild_daily_routine
from services.medical_kb import MEDICAL_CONDITIONS_KB

SAMPLE_DIAGNOSIS_SHEETS = [
    {
        "id": "sample_diabetes_sheet",
        "title": "Sample Diagnosis Sheet – Type 2 Diabetes & Mild Asthma (Aarav)",
        "document_kind": "diagnosis_sheet",
        "text": (
            "CLINICAL CONSULTATION & DIAGNOSIS SUMMARY\n"
            "Patient: Aarav Menon | Age: 26\n"
            "Confirmed Diagnosis: Type 2 Diabetes Mellitus (early stage), Mild Bronchial Asthma\n"
            "Relevant Labs: HbA1c: 7.1%, Fasting Glucose: 138 mg/dL, BP: 118/76 mmHg\n"
            "Prescribed Medications:\n"
            "- Metformin 500mg — Twice daily after meals (morning & dinner)\n"
            "- Salbutamol Inhaler — As needed prior to brisk activity if directed\n"
            "Clinician Instructions: Gradual warm-up before exercise. Avoid sudden intense cold-air sprints. "
            "Pair carbohydrates with fiber/protein. Follow-up HbA1c in 3 months."
        ),
    },
    {
        "id": "sample_knee_oa_sheet",
        "title": "Sample Orthopedic Report – Knee Osteoarthritis & Hypertension (Lakshmi)",
        "document_kind": "diagnosis_sheet",
        "text": (
            "ORTHOPEDIC & GERIATRIC CARE REPORT\n"
            "Patient: Lakshmi Nair | Age: 72\n"
            "Confirmed Diagnosis: Bilateral Knee Osteoarthritis (moderate), Hypertension\n"
            "Vitals: BP: 138/84 mmHg\n"
            "Prescribed Medications:\n"
            "- Amlodipine 5mg — Once daily at 08:00 AM\n"
            "- Calcium + Vitamin D 500mg — Once daily after lunch\n"
            "Restrictions: Avoid jumping, running, deep squats, and exercises with fall risk. "
            "Seated chair mobility and gentle flat-surface walking permitted as tolerated."
        ),
    },
    {
        "id": "sample_pregnancy_sheet",
        "title": "Sample OB/GYN Note – 2nd Trimester Pregnancy & GDM Watch (Priya)",
        "document_kind": "diagnosis_sheet",
        "text": (
            "OBSTETRIC CARE SUMMARY\n"
            "Patient: Priya Sharma | Age: 29 | 22 Weeks (2nd Trimester)\n"
            "Confirmed Status: Pregnancy (2nd Trimester), Gestational Diabetes Mellitus (diet-managed)\n"
            "Prescribed Supplements:\n"
            "- Prenatal Vitamin + Folic Acid 400mcg — Once daily after breakfast\n"
            "Clinician Instructions: Avoid jumping, high-impact aerobics, contact activities, and prolonged supine lying. "
            "Gentle 15-minute post-meal walking and prenatal breathing permitted."
        ),
    },
]

DEMO_PATIENTS = [
    {
        "demo_key": "young_adult_diabetes",
        "email": "aarav.demo@undo.health",
        "full_name": "Aarav Menon",
        "subtitle": "26 yrs • Young Adult • Type 2 Diabetes + Mild Asthma",
        "profile": {
            "age": 26,
            "sex": "male",
            "height_cm": 175.0,
            "weight_kg": 76.0,
            "weight_goal": "improve_glycemic_fitness",
            "population_category": "college_student",
            "pregnancy_status": "not_pregnant",
            "occupation": "Software Graduate Student",
            "lifestyle_summary": "Studies long hours, enjoys energetic movement when free, likes jumping jacks and cycling.",
            "available_exercise_minutes": 30,
            "preferred_workout_time": "evening",
            "activity_level": "moderate",
            "can_walk_independently": True,
            "can_stand_few_minutes": True,
            "can_sit_comfortably": True,
            "can_lift_arms": True,
            "can_bend_knees": True,
            "can_low_impact": True,
            "pain_during_exercise": False,
            "doctor_restricted_activity": False,
            "mobility_limitations": [],
            "doctor_clearance_status": "cleared",
            "doctor_instructions": "Gradual warm-up for mild asthma; carry fast-acting carb if exercising fasted.",
            "wake_time": "07:00",
            "breakfast_time": "08:00",
            "lunch_time": "13:00",
            "dinner_time": "20:00",
            "sleep_time": "23:00",
            "dietary_type": "non_vegetarian",
            "liked_foods": ["Idli", "Dosa", "Eggs", "Fish", "Chapati", "Dal"],
            "disliked_foods": ["Bitter gourd"],
            "allergies": [],
            "food_budget": "moderate",
            "cooking_preference": "mixed",
            "health_goals": ["Steady blood sugar", "Build consistent evening stamina"],
            "onboarding_completed": True,
        },
        "conditions": [
            ("type_2_diabetes", "confirmed_diagnosis", "mild", "Dr. Karthik Rao (Endocrinology)"),
            ("asthma", "confirmed_diagnosis", "mild", "Dr. Karthik Rao"),
        ],
        "exercise_prefs": [
            ("cycling", "Cycling", "enjoy"),
            ("jumping_jacks", "Jumping jacks", "enjoy"),
            ("walking", "Walking", "can_do"),
        ],
        "medications": [
            ("Metformin", "500mg", "Twice daily after meals", ["08:15", "20:15"], "Take after breakfast and dinner as prescribed.", "Dr. Karthik Rao"),
        ],
    },
    {
        "demo_key": "elderly_mobility",
        "email": "lakshmi.demo@undo.health",
        "full_name": "Lakshmi Nair",
        "subtitle": "72 yrs • Elderly • Knee Osteoarthritis & Hypertension",
        "profile": {
            "age": 72,
            "sex": "female",
            "height_cm": 156.0,
            "weight_kg": 64.0,
            "weight_goal": "joint_comfort_mobility",
            "population_category": "elderly",
            "pregnancy_status": "not_pregnant",
            "occupation": "Retired Teacher",
            "lifestyle_summary": "Enjoys calm mornings and gardening; knees ache on stairs or prolonged standing.",
            "available_exercise_minutes": 15,
            "preferred_workout_time": "morning",
            "activity_level": "light",
            "can_walk_independently": True,
            "can_stand_few_minutes": False,
            "can_sit_comfortably": True,
            "can_lift_arms": True,
            "can_bend_knees": False,
            "can_low_impact": True,
            "pain_during_exercise": False,
            "doctor_restricted_activity": True,
            "mobility_limitations": ["knee_pain", "stairs_difficulty", "balance_caution"],
            "doctor_clearance_status": "cleared",
            "doctor_instructions": "Chair exercises & short flat walking permitted. Strictly no jumping, squats, or uneven surfaces.",
            "wake_time": "06:00",
            "breakfast_time": "07:30",
            "lunch_time": "12:30",
            "dinner_time": "19:00",
            "sleep_time": "21:30",
            "dietary_type": "vegetarian",
            "liked_foods": ["Idli", "Puttu", "Dal", "Vegetables", "Curd"],
            "disliked_foods": ["Very spicy food"],
            "allergies": [],
            "food_budget": "moderate",
            "cooking_preference": "home_cooked",
            "health_goals": ["Maintain joint mobility safely", "Keep blood pressure steady"],
            "large_text_mode": True,
            "onboarding_completed": True,
        },
        "conditions": [
            ("knee_osteoarthritis", "confirmed_diagnosis", "moderate", "Dr. Meenakshi S. (Orthopedics)"),
            ("hypertension", "confirmed_diagnosis", "mild", "Dr. Anand Pillai"),
        ],
        "exercise_prefs": [
            ("chair_exercises", "Chair exercises", "enjoy"),
            ("breathing_exercises", "Breathing exercises", "enjoy"),
            ("jumping_jacks", "Jumping jacks", "doctor_restricted"),
            ("squats", "Squats", "cannot_do"),
        ],
        "medications": [
            ("Amlodipine", "5mg", "Once daily", ["08:00"], "Take every morning with water as prescribed.", "Dr. Anand Pillai"),
        ],
    },
    {
        "demo_key": "pregnant_profile",
        "email": "priya.demo@undo.health",
        "full_name": "Priya Sharma",
        "subtitle": "29 yrs • Pregnant (2nd Trimester) • OB-Defined Restrictions",
        "profile": {
            "age": 29,
            "sex": "female",
            "height_cm": 162.0,
            "weight_kg": 66.0,
            "weight_goal": "healthy_pregnancy_support",
            "population_category": "pregnant",
            "pregnancy_status": "trimester_2",
            "pregnancy_notes": "22 weeks gestation; OB/GYN advised no high impact, no supine poses, gentle post-meal walks.",
            "occupation": "Architect (hybrid)",
            "lifestyle_summary": "Managing gestational sugar watch and mild afternoon fatigue.",
            "available_exercise_minutes": 20,
            "preferred_workout_time": "morning",
            "activity_level": "light",
            "can_walk_independently": True,
            "can_stand_few_minutes": True,
            "can_sit_comfortably": True,
            "can_lift_arms": True,
            "can_bend_knees": True,
            "can_low_impact": True,
            "pain_during_exercise": False,
            "doctor_restricted_activity": True,
            "mobility_limitations": ["no_supine_after_t1", "no_high_impact"],
            "doctor_clearance_status": "needs_clearance",
            "doctor_instructions": "Gentle walking & prenatal breathing approved; avoid jumping or fall-risk exercises.",
            "wake_time": "07:00",
            "breakfast_time": "08:00",
            "lunch_time": "13:00",
            "dinner_time": "19:30",
            "sleep_time": "22:00",
            "dietary_type": "eggetarian",
            "liked_foods": ["Idli", "Chapati", "Dal", "Eggs", "Curd", "Vegetables"],
            "disliked_foods": ["Fried snacks"],
            "allergies": ["peanut"],
            "food_budget": "flexible",
            "cooking_preference": "home_cooked",
            "health_goals": ["Safe prenatal energy", "Balanced glucose after meals"],
            "onboarding_completed": True,
        },
        "conditions": [
            ("pregnancy", "confirmed_diagnosis", "moderate", "Dr. Kavita Joshi (OB/GYN)"),
            ("gestational_diabetes", "confirmed_diagnosis", "mild", "Dr. Kavita Joshi (OB/GYN)"),
        ],
        "exercise_prefs": [
            ("walking", "Walking", "enjoy"),
            ("breathing_exercises", "Breathing exercises", "enjoy"),
            ("jumping_jacks", "Jumping jacks", "doctor_restricted"),
        ],
        "medications": [
            ("Prenatal Vitamin + Folic Acid", "400mcg", "Once daily", ["08:30"], "Take after breakfast as advised by OB/GYN.", "Dr. Kavita Joshi"),
        ],
    },
    {
        "demo_key": "office_worker_limited_time",
        "email": "rohan.demo@undo.health",
        "full_name": "Rohan Kulkarni",
        "subtitle": "34 yrs • Office Worker • Lower Back Stiffness & 15-Min Window",
        "profile": {
            "age": 34,
            "sex": "male",
            "height_cm": 178.0,
            "weight_kg": 86.0,
            "weight_goal": "reduce_sedentary_stiffness",
            "population_category": "office_worker",
            "pregnancy_status": "not_pregnant",
            "occupation": "Product Analyst (9 AM – 6 PM Desk Work)",
            "lifestyle_summary": "Back-to-back calls most mornings; only 15 minutes free in the evening plus quick desk stretches.",
            "available_exercise_minutes": 15,
            "preferred_workout_time": "evening",
            "activity_level": "sedentary",
            "can_walk_independently": True,
            "can_stand_few_minutes": True,
            "can_sit_comfortably": True,
            "can_lift_arms": True,
            "can_bend_knees": True,
            "can_low_impact": True,
            "pain_during_exercise": False,
            "doctor_restricted_activity": False,
            "mobility_limitations": ["lower_back_stiffness"],
            "doctor_clearance_status": "cleared",
            "doctor_instructions": "Take 5-minute posture breaks every 90 minutes; avoid heavy spinal loading.",
            "wake_time": "07:30",
            "breakfast_time": "08:30",
            "lunch_time": "13:30",
            "dinner_time": "20:30",
            "sleep_time": "23:30",
            "dietary_type": "non_vegetarian",
            "liked_foods": ["Dosa", "Chapati", "Fish", "Dal", "Rice"],
            "disliked_foods": [],
            "allergies": [],
            "food_budget": "moderate",
            "cooking_preference": "eating_out",
            "health_goals": ["Ease desk back stiffness", "Fit realistic 15-min evening activity"],
            "onboarding_completed": True,
        },
        "conditions": [
            ("lower_back_pain", "confirmed_diagnosis", "mild", "Dr. Vivek Verma (Physiotherapy)"),
        ],
        "exercise_prefs": [
            ("stretching", "Stretching", "enjoy"),
            ("walking", "Walking", "can_do"),
            ("jumping_jacks", "Jumping jacks", "difficult"),
        ],
        "medications": [],
    },
    {
        "demo_key": "bedridden_post_op",
        "email": "meera.demo@undo.health",
        "full_name": "Meera Iyer",
        "subtitle": "58 yrs • Bedridden Post-Op Recovery • Strict Bed-Only Care",
        "profile": {
            "age": 58,
            "sex": "female",
            "height_cm": 160.0,
            "weight_kg": 54.0,
            "weight_goal": "gentle_recovery",
            "population_category": "bedridden",
            "pregnancy_status": "not_pregnant",
            "occupation": "Recovering at Home (Post-Hip Surgery)",
            "lifestyle_summary": "Currently on clinician-advised bed rest following orthopedic surgery.",
            "available_exercise_minutes": 10,
            "preferred_workout_time": "morning",
            "activity_level": "bedbound",
            "can_walk_independently": False,
            "can_stand_few_minutes": False,
            "can_sit_comfortably": False,
            "can_lift_arms": True,
            "can_bend_knees": False,
            "can_low_impact": False,
            "pain_during_exercise": True,
            "doctor_restricted_activity": True,
            "mobility_limitations": ["bedbound", "post_hip_surgery", "no_weight_bearing"],
            "doctor_clearance_status": "restricted_bed_only",
            "doctor_instructions": "Only bed-based ankle pumps and gentle deep breathing permitted until ortho follow-up.",
            "wake_time": "07:00",
            "breakfast_time": "08:00",
            "lunch_time": "12:30",
            "dinner_time": "19:00",
            "sleep_time": "21:30",
            "dietary_type": "vegetarian",
            "liked_foods": ["Idli", "Dal", "Vegetables", "Curd"],
            "disliked_foods": [],
            "allergies": [],
            "food_budget": "moderate",
            "cooking_preference": "home_cooked",
            "health_goals": ["Prevent stiffness safely in bed", "Support surgical wound healing"],
            "onboarding_completed": True,
        },
        "conditions": [
            ("post_op_recovery", "confirmed_diagnosis", "severe", "Dr. Rajesh Nambiar (Orthopedic Surgeon)"),
        ],
        "exercise_prefs": [
            ("bed_mobility", "Bed-based mobility exercises", "can_do"),
            ("breathing_exercises", "Breathing exercises", "enjoy"),
            ("walking", "Walking", "doctor_restricted"),
            ("jumping_jacks", "Jumping jacks", "doctor_restricted"),
            ("squats", "Squats", "doctor_restricted"),
        ],
        "medications": [
            ("Calcium + Vitamin D", "500mg", "Once daily after lunch", ["13:00"], "Follow surgical discharge sheet.", "Dr. Rajesh Nambiar"),
        ],
    },
]


def ensure_demo_users_seeded(db: Session) -> None:
    today = date.today()
    for p in DEMO_PATIENTS:
        existing = db.query(User).filter(User.demo_key == p["demo_key"]).first()
        if existing:
            continue
        user = User(
            email=p["email"],
            full_name=p["full_name"],
            password_hash=hash_password("demo1234"),
            role="demo",
            is_demo=True,
            demo_key=p["demo_key"],
        )
        db.add(user)
        db.flush()

        profile = HealthProfile(user_id=user.id, **p["profile"])
        db.add(profile)
        db.flush()

        for cond_key, status_val, sev, doc_by in p["conditions"]:
            kb = MEDICAL_CONDITIONS_KB[cond_key]
            db.add(MedicalCondition(
                user_id=user.id,
                name=kb["name"],
                normalized_key=cond_key,
                status=status_val,
                severity=sev,
                diagnosed_by=doc_by,
                diagnosis_date=(today - timedelta(days=45)).isoformat(),
                symptoms=[],
                extracted_findings=[f"Confirmed on clinical profile by {doc_by}"],
                exercise_restrictions=kb["possible_exercise_restrictions"],
                dietary_considerations=kb["dietary_considerations"],
                doctor_questions=kb["doctor_questions"],
                plain_explanation=kb["plain_explanation"],
                confirmed_by_user=True,
                is_active=True,
            ))

        for ex_id, cat, pref_val in p["exercise_prefs"]:
            db.add(ExercisePreference(
                user_id=user.id,
                exercise_id=ex_id,
                category=cat,
                preference=pref_val,
            ))

        for med_name, dose, freq, times, instr, doc in p["medications"]:
            db.add(MedicationReminder(
                user_id=user.id,
                medication_name=med_name,
                dosage=dose,
                frequency=freq,
                scheduled_times=times,
                instructions=instr,
                prescribed_by=doc,
                start_date=(today - timedelta(days=14)).isoformat(),
                taken_today={t: False for t in times},
                is_active=True,
            ))

        db.add(DoctorAppointment(
            user_id=user.id,
            doctor_name=p["conditions"][0][3].split("(")[0].strip(),
            specialty="Primary / Specialist Follow-up",
            hospital_name="UNDO Partner Care Clinic",
            contact_phone="+91-484-555-0192",
            appointment_date=(today + timedelta(days=5)).isoformat(),
            appointment_time="10:30",
            follow_up_date=(today + timedelta(days=35)).isoformat(),
            notes="Bring latest daily routine adherence & symptom summary from UNDO.",
            reminder_enabled=True,
            status="upcoming",
        ))

        db.add(HealthHistoryEvent(
            user_id=user.id,
            actor="clinical_safety_engine",
            category="profile",
            field_path="initial_demo_setup",
            previous_value=None,
            new_value={"population_category": p["profile"]["population_category"]},
            reason="Synthetic Hackathon Demo profile initialized",
            is_clinical_record=True,
            reversible=False,
            verified_by_user=True,
        ))

        db.commit()
        rebuild_daily_routine(db, user.id)
