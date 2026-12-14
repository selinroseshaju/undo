"""
Curated medical knowledge base for UNDO.
All entries distinguish evidence-based clinical education from AI personalization,
include plain-English explanations, possible exercise/diet considerations, and source references.
"""

from typing import Dict, List, Any

MEDICAL_CONDITIONS_KB: Dict[str, Dict[str, Any]] = {
    "type_2_diabetes": {
        "name": "Type 2 Diabetes Mellitus",
        "aliases": ["diabetes", "type 2 diabetes", "t2dm", "sugar", "high blood sugar", "hyperglycemia", "diabetic"],
        "plain_explanation": (
            "Type 2 diabetes means your body either resists insulin or doesn't use it effectively, "
            "causing blood sugar (glucose) to stay higher than usual. Consistent gentle movement and "
            "balanced meals with fiber and protein help your muscles use glucose naturally."
        ),
        "possible_exercise_restrictions": [
            "Check blood sugar before and after exercise if you take insulin or sulfonylureas to avoid low blood sugar (hypoglycemia).",
            "Wear supportive, well-fitting footwear and inspect feet daily if you have numbness or tingling (neuropathy).",
            "Avoid sudden intense exertion if blood sugar is above 250 mg/dL with ketones or if you have untreated eye changes (retinopathy)."
        ],
        "dietary_considerations": [
            "Pair carbohydrates with fiber, healthy fats, or protein to slow blood sugar spikes.",
            "Choose whole grains (oats, brown rice, chapati, millets) and limit sugary drinks or refined sweets.",
            "Keep meal timings steady to stay aligned with prescribed diabetes medications."
        ],
        "doctor_questions": [
            "What is my target HbA1c and fasting blood glucose range?",
            "Do any of my medications require carrying a fast-acting snack during exercise?",
            "Should I avoid high-impact foot exercises due to nerve or eye screening findings?"
        ],
        "source": "American Diabetes Association (ADA) Standards of Care & WHO Physical Activity Guidelines",
        "safety_tags": ["monitor_glucose", "foot_care"]
    },
    "hypertension": {
        "name": "Hypertension (High Blood Pressure)",
        "aliases": ["hypertension", "high blood pressure", "high bp", "bp", "elevated blood pressure"],
        "plain_explanation": (
            "Hypertension means the force of blood pushing against your blood vessel walls is consistently higher than normal. "
            "Steady, rhythmic movement (like walking or light cycling) and lower-sodium home meals help ease pressure on your heart and vessels."
        ),
        "possible_exercise_restrictions": [
            "Avoid holding your breath while straining (Valsalva maneuver) during heavy lifting.",
            "Skip sudden explosive movements or very high-intensity sprints unless cleared by your doctor.",
            "Stop and rest if you feel dizzy, lightheaded, or notice chest tightness."
        ],
        "dietary_considerations": [
            "Reduce added salt, pickles, papads, and ultra-processed packaged snacks.",
            "Include potassium-rich whole vegetables and fruits (unless your doctor advised potassium limits for kidney reasons).",
            "Stay hydrated and limit excess caffeine."
        ],
        "doctor_questions": [
            "What blood pressure reading is safe for me to begin moderate exercise?",
            "Do my blood pressure medicines cause dizziness when standing up quickly?",
            "Should I follow a specific daily sodium limit?"
        ],
        "source": "AHA/ACC Hypertension Guidelines & DASH Dietary Pattern",
        "safety_tags": ["avoid_valsalva", "low_sodium"]
    },
    "knee_osteoarthritis": {
        "name": "Knee Osteoarthritis / Joint Pain",
        "aliases": ["osteoarthritis", "knee pain", "knee osteoarthritis", "arthritis", "joint pain", "oa knee", "knee injury"],
        "plain_explanation": (
            "Knee osteoarthritis involves gradual wear of the cushioning cartilage in the knee joint, which can cause stiffness or aching. "
            "Low-impact, joint-friendly movement strengthens the muscles supporting the knee without pounding the joint."
        ),
        "possible_exercise_restrictions": [
            "Avoid high-impact jumping (such as jumping jacks, burpees, or running on hard surfaces).",
            "Avoid deep squats or forced knee bending beyond a pain-free range.",
            "Prefer seated, water-based, or flat-surface low-impact movements."
        ],
        "dietary_considerations": [
            "Include anti-inflammatory whole foods like leafy greens, turmeric, berries, nuts, and omega-3 rich fish or flaxseeds.",
            "Adequate protein and vitamin D/calcium support muscle and bone health."
        ],
        "doctor_questions": [
            "Which range of knee bending is safe for me right now?",
            "Would physiotherapy or a supportive brace help before adding walking duration?",
            "What pain level during activity means I should stop?"
        ],
        "source": "Osteoarthritis Research Society International (OARSI) Guidelines",
        "safety_tags": ["no_jumping", "no_deep_squats", "low_impact_only"]
    },
    "asthma": {
        "name": "Asthma (Reactive Airways)",
        "aliases": ["asthma", "bronchial asthma", "wheezing", "shortness of breath"],
        "plain_explanation": (
            "Asthma causes temporary narrowing and inflammation in your airways, making breathing feel tight during triggers like cold air or sudden intense exertion. "
            "Gradual warm-ups and paced breathing exercises improve stamina safely."
        ),
        "possible_exercise_restrictions": [
            "Always do a slow 5-10 minute warm-up and cool-down.",
            "Keep your prescribed rescue inhaler nearby during activity if directed by your doctor.",
            "Avoid exercising outdoors in very cold, dry, or high-pollution air."
        ],
        "dietary_considerations": [
            "Avoid known food triggers or sulfite preservatives if sensitive.",
            "Maintain good hydration to keep airway secretions thin."
        ],
        "doctor_questions": [
            "Should I use my reliever inhaler before planned exercise?",
            "What peak flow or breathing signs mean I should pause activity?"
        ],
        "source": "GINA Global Strategy for Asthma Management",
        "safety_tags": ["gradual_warmup", "breathing_support"]
    },
    "pregnancy": {
        "name": "Pregnancy (Antenatal Care)",
        "aliases": ["pregnant", "pregnancy", "antenatal", "expecting", "trimester", "gestational"],
        "plain_explanation": (
            "During pregnancy, your body supports a growing baby, shifting your center of gravity, relaxing ligaments, and increasing heart workload. "
            "Gentle, OB/GYN-approved movement helps circulation and comfort, while high-impact or fall-risk exercises must be avoided."
        ),
        "possible_exercise_restrictions": [
            "No jumping, contact sports, or exercises with fall or abdominal-trauma risk.",
            "After the first trimester, avoid lying flat on your back (supine) for prolonged periods.",
            "Stop immediately and call your doctor if you experience bleeding, dizziness, contractions, fluid leakage, or chest pain."
        ],
        "dietary_considerations": [
            "Prioritize folate, iron, calcium, protein, and safe hydration; avoid extreme calorie restriction.",
            "Avoid unpasteurized dairy, raw/undercooked meat/eggs, and high-mercury fish."
        ],
        "doctor_questions": [
            "Do I have any pregnancy conditions (such as placenta previa or preeclampsia) that restrict physical activity?",
            "Which trimester-specific movements are safest for me?"
        ],
        "source": "ACOG Committee Opinion on Physical Activity During Pregnancy",
        "safety_tags": ["pregnancy_safe_only", "no_jumping", "no_supine_after_t1", "requires_ob_clearance"]
    },
    "gestational_diabetes": {
        "name": "Gestational Diabetes Mellitus (GDM)",
        "aliases": ["gestational diabetes", "gdm", "pregnancy diabetes"],
        "plain_explanation": (
            "Gestational diabetes is elevated blood sugar that develops during pregnancy. Gentle post-meal walks (when cleared by your OB/GYN) "
            "and balanced, steady carbohydrate portions help keep both parent and baby safe."
        ),
        "possible_exercise_restrictions": [
            "Follow all pregnancy safety restrictions (no jumping, no fall risk, no prolonged flat-back exercises).",
            "Monitor blood glucose as directed by your obstetric care team."
        ],
        "dietary_considerations": [
            "Distribute complex carbohydrates evenly across small meals and snacks.",
            "Pair carbs with protein (eggs, dal, paneer, curd, nuts) and non-starchy vegetables."
        ],
        "doctor_questions": [
            "What are my target fasting and 1-hour/2-hour post-meal glucose numbers?",
            "Is a 10-15 minute gentle walk after meals approved for me?"
        ],
        "source": "ACOG & ADA Gestational Diabetes Care Guidelines",
        "safety_tags": ["pregnancy_safe_only", "no_jumping", "monitor_glucose", "requires_ob_clearance"]
    },
    "lower_back_pain": {
        "name": "Lower Back Pain / Lumbar Strain",
        "aliases": ["back pain", "lower back pain", "lumbar", "sciatica", "slip disc", "disc bulge", "spine"],
        "plain_explanation": (
            "Lower back discomfort often comes from prolonged sitting, muscle stiffness, or disc irritation. "
            "Gentle posture resets, supported walking, and core-stabilizing movements help without twisting or jarring the spine."
        ),
        "possible_exercise_restrictions": [
            "Avoid high-impact jumping, heavy spinal loading, or sudden twisting.",
            "Stop any movement that causes sharp, shooting pain, numbness, or tingling down the legs."
        ],
        "dietary_considerations": [
            "Adequate hydration, vitamin D, calcium, and anti-inflammatory foods support recovery."
        ],
        "doctor_questions": [
            "Do I have nerve compression or disc findings that require physiotherapy first?",
            "Are gentle pelvic tilts or seated stretches safe for my spine?"
        ],
        "source": "NICE Guidelines on Low Back Pain and Sciatica",
        "safety_tags": ["no_jumping", "spine_gentle"]
    },
    "post_op_recovery": {
        "name": "Post-Operative / Surgical Recovery",
        "aliases": ["post-op", "post operative", "surgery", "hip surgery", "knee replacement", "recovery", "bedridden", "fracture"],
        "plain_explanation": (
            "After surgery or prolonged bed rest, your tissues need protected time to heal. "
            "Only clinician-permitted, gentle range-of-motion or bed-based circulation exercises should be performed."
        ),
        "possible_exercise_restrictions": [
            "Clinician clearance is mandatory before progressing beyond prescribed bed or chair movements.",
            "Strictly avoid standing, jumping, weight-bearing, or unapproved bending unless your surgeon clears it."
        ],
        "dietary_considerations": [
            "Prioritize protein, vitamin C, zinc, fiber, and fluids to support wound healing and prevent constipation."
        ],
        "doctor_questions": [
            "Exactly which movements and weight-bearing levels are permitted this week?",
            "When is my next physiotherapy reassessment?"
        ],
        "source": "Enhanced Recovery After Surgery (ERAS) & Rehabilitation Protocols",
        "safety_tags": ["bed_or_clinician_only", "requires_clinician_clearance", "no_jumping", "no_squats"]
    },
    "hypothyroidism": {
        "name": "Hypothyroidism (Underactive Thyroid)",
        "aliases": ["hypothyroidism", "thyroid", "low thyroid", "hashimoto"],
        "plain_explanation": (
            "Hypothyroidism means your thyroid gland produces less hormone than usual, which can slow energy levels and cause fatigue or joint stiffness. "
            "Consistent, low-to-moderate movement helps energy and mood without exhausting your body."
        ),
        "possible_exercise_restrictions": [
            "Pace workouts gradually if experiencing fatigue or muscle aches.",
            "Allow extra recovery days if joints feel stiff."
        ],
        "dietary_considerations": [
            "Take thyroid medication on an empty stomach as prescribed, separated from calcium/iron supplements or soy/coffee by the advised window.",
            "Include balanced iodine, selenium, and protein sources."
        ],
        "doctor_questions": [
            "When should my TSH levels be rechecked?",
            "Are there supplements or foods I should separate from my morning thyroid tablet?"
        ],
        "source": "American Thyroid Association (ATA) Patient Guidelines",
        "safety_tags": ["gentle_pacing"]
    },
    "cardiac_condition": {
        "name": "Cardiovascular / Heart Condition",
        "aliases": ["heart disease", "coronary", "cardiac", "arrhythmia", "heart failure", "angina", "stent", "bypass"],
        "plain_explanation": (
            "Heart-related conditions require carefully paced activity supervised or cleared by a cardiologist. "
            "Cardiac rehabilitation principles prioritize gentle warm-ups, steady breathing, and avoiding sudden spikes in strain."
        ),
        "possible_exercise_restrictions": [
            "Requires explicit physician/cardiologist clearance before starting or changing an exercise routine.",
            "No high-intensity intervals, heavy straining, or pushing through chest discomfort or breathlessness."
        ],
        "dietary_considerations": [
            "Follow a heart-healthy low-sodium, low-saturated-fat eating pattern rich in vegetables, whole grains, and healthy fats."
        ],
        "doctor_questions": [
            "What is my safe target heart rate or perceived exertion limit?",
            "Am I eligible for a supervised cardiac rehabilitation program?"
        ],
        "source": "AHA/AACVPR Cardiac Rehabilitation Guidelines",
        "safety_tags": ["requires_clinician_clearance", "no_jumping", "low_impact_only"]
    },
    "chronic_kidney_disease": {
        "name": "Chronic Kidney Disease (CKD)",
        "aliases": ["kidney disease", "ckd", "renal", "high creatinine", "kidney"],
        "plain_explanation": (
            "Chronic kidney disease means the kidneys filter waste and fluids more slowly than normal. "
            "Nutrition often requires tailored limits on sodium, potassium, phosphorus, or protein based on lab values."
        ),
        "possible_exercise_restrictions": [
            "Favor mild-to-moderate aerobic and light mobility work based on energy and blood pressure control."
        ],
        "dietary_considerations": [
            "Monitor sodium, potassium (e.g., bananas, potatoes, coconut water), and phosphorus carefully with your nephrologist/dietitian.",
            "Confirm daily fluid and protein targets with your doctor."
        ],
        "doctor_questions": [
            "Do my current potassium and phosphorus labs require restricting high-potassium fruits?",
            "What is my recommended daily fluid and protein intake?"
        ],
        "source": "KDIGO Clinical Practice Guideline for CKD",
        "safety_tags": ["potassium_caution", "low_sodium"]
    },
    "anemia": {
        "name": "Iron-Deficiency Anemia / Low Hemoglobin",
        "aliases": ["anemia", "low hemoglobin", "low hb", "iron deficiency", "fatigue"],
        "plain_explanation": (
            "Anemia means your blood carries less oxygen than usual, often leading to tiredness, dizziness, or breathlessness on exertion. "
            "Gentle movement paired with iron- and vitamin C-rich meals supports recovery while avoiding over-exertion."
        ),
        "possible_exercise_restrictions": [
            "Avoid exhausting high-intensity workouts until hemoglobin recovers.",
            "Stop immediately if you feel dizzy, faint, or short of breath."
        ],
        "dietary_considerations": [
            "Include iron-rich foods (spinach, lentils/dal, dates, jaggery in moderation, lean meats/eggs) paired with vitamin C (lemon, amla, orange) to boost absorption.",
            "Avoid tea or coffee right with iron-rich meals."
        ],
        "doctor_questions": [
            "What is causing my low hemoglobin, and how long should I take iron supplements?",
            "At what hemoglobin level can I safely increase exercise intensity?"
        ],
        "source": "WHO Nutritional Anaemias Guidance",
        "safety_tags": ["gentle_pacing"]
    },
}

MEDICAL_GLOSSARY: Dict[str, str] = {
    "HbA1c": "A 3-month average of your blood sugar levels (normal is typically below 5.7%; 6.5%+ often indicates diabetes).",
    "Hypertension": "Persistently elevated blood pressure (commonly 130/80 mmHg or higher depending on clinical guidelines).",
    "Osteoarthritis": "Gradual wearing down of protective joint cartilage causing stiffness or ache.",
    "Hypoglycemia": "Low blood sugar (below 70 mg/dL), which can cause shakiness, sweating, or dizziness.",
    "Supine": "Lying flat on your back facing upward.",
    "MET": "Metabolic Equivalent of Task — a standard measure of how much energy an activity uses compared to resting quietly.",
    "Creatinine": "A waste marker filtered by the kidneys; elevated levels can warrant kidney function review.",
    "Hemoglobin": "The oxygen-carrying protein in red blood cells.",
    "Trimester": "One of the three ~3-month stages of pregnancy.",
    "PRN": "Medical shorthand meaning 'take as needed' according to doctor instructions.",
    "BD / BID": "Medical shorthand meaning 'twice daily'.",
    "OD": "Medical shorthand meaning 'once daily'.",
}


def search_conditions(query: str) -> List[Dict[str, Any]]:
    q = (query or "").strip().lower()
    results = []
    for key, info in MEDICAL_CONDITIONS_KB.items():
        haystack = " ".join([info["name"], key] + info["aliases"]).lower()
        if not q or q in haystack or any(word in haystack for word in q.split() if len(word) > 2):
            results.append({"key": key, **info})
    return results


def match_condition_key(text: str) -> str | None:
    t = (text or "").strip().lower()
    if not t:
        return None
    for key, info in MEDICAL_CONDITIONS_KB.items():
        if t == key or t == info["name"].lower():
            return key
        for alias in info["aliases"]:
            if alias in t:
                return key
    return None
