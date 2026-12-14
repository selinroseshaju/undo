from fastapi import APIRouter
from services.seed_demo import DEMO_PATIENTS, SAMPLE_DIAGNOSIS_SHEETS

router = APIRouter(prefix="/api/demo", tags=["demo"])

HACKATHON_STEPS = [
    {"step": 1, "title": "Upload a Sample Diagnosis Sheet", "route": "/diagnosis", "hint": "Use the 1-click Sample Sheet button or upload a PDF/JPG/PNG."},
    {"step": 2, "title": "AI Extracts Medical Info & Explains Terms", "route": "/diagnosis", "hint": "Review extracted condition, labs, medications, and plain-English summary."},
    {"step": 3, "title": "Confirm the Medical Condition", "route": "/diagnosis", "hint": "Click Confirm & Save to Profile so UNDO safely activates clinical rules."},
    {"step": 4, "title": "Complete Personal & Physical Ability Assessment", "route": "/onboarding", "hint": "Check walking, standing, knee bending, and daily time availability."},
    {"step": 5, "title": "Select Preferred Exercises", "route": "/exercises", "hint": "Tag exercises you enjoy, find difficult, cannot do, or doctor-restricted."},
    {"step": 6, "title": "Generate Personalized Workout ('MY BODY, MY WORKOUT')", "route": "/exercise-planner", "hint": "Try a 100 kcal Jumping Jacks target — watch UNDO adapt safely!"},
    {"step": 7, "title": "Enter a Food Item in 'CAN I EAT THIS?'", "route": "/food-analyzer", "hint": "Try 'Banana' or 'Mango' and compare across diabetic vs elderly profiles."},
    {"step": 8, "title": "Review Profile-Aware Nutritional Guidance", "route": "/diet-planner", "hint": "See GREEN/YELLOW/RED ratings and Indian/global meal schedule."},
    {"step": 9, "title": "Add a Doctor Appointment & Medication Check", "route": "/appointments", "hint": "Schedule a clinic visit with follow-up date and reminder."},
    {"step": 10, "title": "Open UNDO AI Assistant & Adapt Today's Routine", "route": "/assistant", "hint": "Say 'I cannot do jumping jacks because my knees hurt' or 'I have only 10 minutes today'."},
]


@router.get("/profiles")
def get_demo_profiles():
    return {
        "profiles": [
            {
                "demo_key": p["demo_key"],
                "full_name": p["full_name"],
                "email": p["email"],
                "subtitle": p["subtitle"],
                "population_category": p["profile"]["population_category"],
                "available_minutes": p["profile"]["available_exercise_minutes"],
                "conditions": [c[0] for c in p["conditions"]],
            }
            for p in DEMO_PATIENTS
        ],
        "sample_sheets": SAMPLE_DIAGNOSIS_SHEETS,
        "walkthrough_steps": HACKATHON_STEPS,
    }
