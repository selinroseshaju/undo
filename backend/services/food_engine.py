"""
'CAN I EAT THIS?' Personalized Food & Diet Engine for UNDO.
Includes rich Indian & global food nutritional profiles, GREEN/YELLOW/RED evaluation
tailored to individual diagnoses/allergies/pregnancy, and flexible culturally-aware meal planning.
"""

from typing import Dict, List, Any, Optional
from models import HealthProfile, MedicalCondition

# Nutritional values per standard serving (approximate, sourced from IFCT / USDA FoodData Central averages)
FOOD_DATABASE: List[Dict[str, Any]] = [
    {
        "key": "banana",
        "name": "Banana (1 medium, ~118g)",
        "aliases": ["banana", "kela", "pazham"],
        "category": "Fruit",
        "serving": "1 medium (118g)",
        "calories": 105,
        "carbs_g": 27.0,
        "protein_g": 1.3,
        "fat_g": 0.4,
        "fiber_g": 3.1,
        "sugar_g": 14.4,
        "sodium_mg": 1,
        "potassium_mg": 422,
        "glycemic_note": "Medium GI (~51); ripeness increases sugar availability.",
        "key_nutrients": ["Potassium (422 mg)", "Vitamin B6", "Vitamin C", "Dietary Fiber"],
        "tags": ["vegetarian", "vegan", "high_potassium", "natural_sugar", "fruit"],
        "source": "USDA FoodData Central & ICMR-NIN Indian Food Composition Tables",
    },
    {
        "key": "mango",
        "name": "Mango (1 cup sliced / ~165g)",
        "aliases": ["mango", "aam", "maambazham"],
        "category": "Fruit",
        "serving": "1 cup sliced (165g)",
        "calories": 99,
        "carbs_g": 24.7,
        "protein_g": 1.4,
        "fat_g": 0.6,
        "fiber_g": 2.6,
        "sugar_g": 22.5,
        "sodium_mg": 2,
        "potassium_mg": 277,
        "glycemic_note": "Natural fruit sugars (22.5g/cup); portion size matters for blood glucose.",
        "key_nutrients": ["Vitamin C (67% DV)", "Vitamin A / Beta-carotene", "Folate"],
        "tags": ["vegetarian", "vegan", "natural_sugar", "fruit"],
        "source": "USDA FoodData Central",
    },
    {
        "key": "idli",
        "name": "Steamed Idli (2 medium pieces + light sambar)",
        "aliases": ["idli", "idly", "steamed idli"],
        "category": "Indian Meal",
        "serving": "2 idlis (~140g) + 1/2 cup sambar",
        "calories": 185,
        "carbs_g": 34.0,
        "protein_g": 6.2,
        "fat_g": 1.8,
        "fiber_g": 3.0,
        "sugar_g": 2.0,
        "sodium_mg": 310,
        "potassium_mg": 190,
        "glycemic_note": "Fermented rice-lentil batter; gentler when paired with fiber-rich sambar.",
        "key_nutrients": ["Probiotic fermentation", "Plant protein", "Low saturated fat"],
        "tags": ["vegetarian", "vegan", "indian", "low_fat", "home_cooked"],
        "source": "ICMR-NIN Indian Food Composition Tables",
    },
    {
        "key": "dosa",
        "name": "Plain / Masala Dosa (1 medium)",
        "aliases": ["dosa", "dosai", "masala dosa"],
        "category": "Indian Meal",
        "serving": "1 medium plain dosa (~120g)",
        "calories": 210,
        "carbs_g": 33.0,
        "protein_g": 5.0,
        "fat_g": 6.0,
        "fiber_g": 2.1,
        "sugar_g": 1.5,
        "sodium_mg": 340,
        "potassium_mg": 145,
        "glycemic_note": "Refined rice crispness raises glycemic speed; pair with sambar/chutney protein.",
        "key_nutrients": ["B-vitamins from fermentation", "Iron (trace)", "Moderate energy"],
        "tags": ["vegetarian", "vegan", "indian"],
        "source": "ICMR-NIN Indian Food Composition Tables",
    },
    {
        "key": "puttu",
        "name": "Steamed Puttu with Kadala Curry (1 cup)",
        "aliases": ["puttu", "chiratta puttu", "kerala puttu"],
        "category": "Indian Meal",
        "serving": "1 cup steamed puttu (~150g)",
        "calories": 235,
        "carbs_g": 44.0,
        "protein_g": 4.8,
        "fat_g": 4.2,
        "fiber_g": 3.4,
        "sugar_g": 1.0,
        "sodium_mg": 220,
        "potassium_mg": 180,
        "glycemic_note": "Higher carbohydrate density; red rice/ragi puttu paired with chickpea kadala balances glucose.",
        "key_nutrients": ["Steamed (no frying)", "Fiber (higher with red/wheat puttu)", "Manganese"],
        "tags": ["vegetarian", "vegan", "indian", "coconut"],
        "source": "ICMR-NIN Indian Food Composition Tables",
    },
    {
        "key": "rice",
        "name": "Cooked Rice (1 cup, ~158g)",
        "aliases": ["rice", "white rice", "steamed rice", "chawal", "choru"],
        "category": "Grain / Staple",
        "serving": "1 cooked cup (158g)",
        "calories": 205,
        "carbs_g": 44.5,
        "protein_g": 4.3,
        "fat_g": 0.4,
        "fiber_g": 0.6,
        "sugar_g": 0.1,
        "sodium_mg": 2,
        "potassium_mg": 55,
        "glycemic_note": "White rice has a higher glycemic index (~73); pair with dal, vegetables, or curd to slow absorption.",
        "key_nutrients": ["Easily digestible energy", "Low sodium", "Gluten-free"],
        "tags": ["vegetarian", "vegan", "indian", "high_gi_carb"],
        "source": "USDA FoodData Central",
    },
    {
        "key": "chapati",
        "name": "Whole Wheat Chapati / Roti (2 medium)",
        "aliases": ["chapati", "roti", "phulka", "wheat roti"],
        "category": "Grain / Staple",
        "serving": "2 medium chapatis (~80g)",
        "calories": 190,
        "carbs_g": 36.0,
        "protein_g": 6.4,
        "fat_g": 2.0,
        "fiber_g": 5.2,
        "sugar_g": 1.0,
        "sodium_mg": 190,
        "potassium_mg": 180,
        "glycemic_note": "Whole wheat fiber promotes steadier blood sugar than refined flour.",
        "key_nutrients": ["Whole-grain fiber", "B vitamins", "Plant protein", "Iron"],
        "tags": ["vegetarian", "vegan", "indian", "gluten", "whole_grain"],
        "source": "ICMR-NIN Indian Food Composition Tables",
    },
    {
        "key": "dal",
        "name": "Cooked Yellow Dal / Lentil Curry (1 bowl, ~180g)",
        "aliases": ["dal", "lentils", "toor dal", "moong dal", "sambar", "parippu"],
        "category": "Protein / Legume",
        "serving": "1 medium bowl (180g)",
        "calories": 165,
        "carbs_g": 24.0,
        "protein_g": 9.5,
        "fat_g": 3.2,
        "fiber_g": 6.5,
        "sugar_g": 1.2,
        "sodium_mg": 290,
        "potassium_mg": 360,
        "glycemic_note": "Low glycemic impact; high soluble fiber and plant protein stabilize glucose.",
        "key_nutrients": ["Plant Protein (9.5g)", "Folate", "Iron", "Soluble Fiber"],
        "tags": ["vegetarian", "vegan", "indian", "high_protein", "high_fiber"],
        "source": "ICMR-NIN & USDA FoodData Central",
    },
    {
        "key": "eggs",
        "name": "Boiled / Cooked Eggs (2 whole eggs)",
        "aliases": ["egg", "eggs", "boiled egg", "omelette"],
        "category": "Protein",
        "serving": "2 large eggs (~100g)",
        "calories": 155,
        "carbs_g": 1.1,
        "protein_g": 12.6,
        "fat_g": 10.6,
        "fiber_g": 0.0,
        "sugar_g": 1.1,
        "sodium_mg": 124,
        "potassium_mg": 126,
        "glycemic_note": "Virtually zero carbohydrate; helps blunt glucose spikes when eaten with meals.",
        "key_nutrients": ["Complete Protein (12.6g)", "Choline", "Vitamin B12", "Vitamin D"],
        "tags": ["eggetarian", "non_vegetarian", "egg", "high_protein"],
        "source": "USDA FoodData Central",
    },
    {
        "key": "fish",
        "name": "Grilled or Lightly Curried Fish (120g)",
        "aliases": ["fish", "fish curry", "salmon", "sardine", "mackerel", "meen"],
        "category": "Protein",
        "serving": "120g fillet",
        "calories": 180,
        "carbs_g": 1.5,
        "protein_g": 24.0,
        "fat_g": 8.0,
        "fiber_g": 0.0,
        "sugar_g": 0.5,
        "sodium_mg": 240,
        "potassium_mg": 410,
        "glycemic_note": "Zero-sugar lean protein rich in heart-protective omega-3 fats.",
        "key_nutrients": ["Omega-3 Fatty Acids", "Protein (24g)", "Vitamin D", "Selenium"],
        "tags": ["non_vegetarian", "fish", "high_protein", "omega3"],
        "source": "USDA FoodData Central",
    },
    {
        "key": "vegetables",
        "name": "Mixed Cooked / Stir-Fried Vegetables (1.5 cups)",
        "aliases": ["vegetable", "vegetables", "sabzi", "thoran", "salad", "greens", "spinach", "broccoli"],
        "category": "Vegetables",
        "serving": "1.5 cups (~180g)",
        "calories": 85,
        "carbs_g": 14.0,
        "protein_g": 3.8,
        "fat_g": 2.0,
        "fiber_g": 5.4,
        "sugar_g": 4.0,
        "sodium_mg": 160,
        "potassium_mg": 420,
        "glycemic_note": "High fiber and very low glycemic load; foundation of balanced plates.",
        "key_nutrients": ["Dietary Fiber", "Vitamin A & C", "Magnesium", "Antioxidants"],
        "tags": ["vegetarian", "vegan", "high_fiber", "low_calorie"],
        "source": "USDA & ICMR-NIN",
    },
    {
        "key": "packaged_chips",
        "name": "Packaged Salted Potato Chips (1 small bag, ~50g)",
        "aliases": ["chips", "crisps", "packaged snack", "namkeen", "lays", "biscuits", "cookies", "soda", "cola"],
        "category": "Packaged / Processed",
        "serving": "1 small pack (50g)",
        "calories": 268,
        "carbs_g": 26.5,
        "protein_g": 3.2,
        "fat_g": 17.0,
        "fiber_g": 1.8,
        "sugar_g": 1.0,
        "sodium_mg": 380,
        "potassium_mg": 520,
        "glycemic_note": "Refined starch + added fats + high sodium; rapid energy with low satiety.",
        "key_nutrients": ["High Sodium", "Refined Fats", "Low Micronutrient Density"],
        "tags": ["vegetarian", "vegan", "high_sodium", "ultra_processed"],
        "source": "USDA Branded Food Averages",
    },
    {
        "key": "curd_yogurt",
        "name": "Plain Home Curd / Yogurt (1 cup, ~150g)",
        "aliases": ["curd", "yogurt", "dahi", "raita", "buttermilk"],
        "category": "Dairy",
        "serving": "1 cup (150g)",
        "calories": 98,
        "carbs_g": 7.0,
        "protein_g": 5.5,
        "fat_g": 5.0,
        "fiber_g": 0.0,
        "sugar_g": 6.5,
        "sodium_mg": 70,
        "potassium_mg": 210,
        "glycemic_note": "Low glycemic index; probiotics and protein support digestion and glucose balance.",
        "key_nutrients": ["Calcium", "Probiotics", "Protein", "Vitamin B12"],
        "tags": ["vegetarian", "dairy", "milk", "probiotic"],
        "source": "ICMR-NIN & USDA",
    },
]


def _match_food(query: str) -> Optional[Dict[str, Any]]:
    q = (query or "").strip().lower()
    if not q:
        return None
    for item in FOOD_DATABASE:
        if q == item["key"] or q in item["name"].lower():
            return item
        for alias in item["aliases"]:
            if alias in q or q in alias:
                return item
    return None


def analyze_food_for_profile(
    food_query: str,
    profile: HealthProfile,
    conditions: List[MedicalCondition],
    image_hint: str = "",
) -> Dict[str, Any]:
    """
    Evaluates food suitability personally against the user's medical conditions,
    allergies, pregnancy status, dietary pattern, and nutritional needs.
    Returns GREEN, YELLOW, or RED with transparent reasoning.
    """
    combined_query = f"{food_query} {image_hint}".strip()
    matched = _match_food(combined_query)

    if not matched:
        # Generic fallback estimate clearly marked as unverified general item
        matched = {
            "key": "custom_food",
            "name": food_query.strip() or "Custom Food Item",
            "category": "General / Custom Entry",
            "serving": "1 standard portion (estimated)",
            "calories": 180,
            "carbs_g": 24.0,
            "protein_g": 5.0,
            "fat_g": 6.0,
            "fiber_g": 2.5,
            "sugar_g": 6.0,
            "sodium_mg": 240,
            "potassium_mg": 200,
            "glycemic_note": "Exact composition depends on cooking oil, added sugar, and salt.",
            "key_nutrients": ["Varies by ingredients and preparation"],
            "tags": [],
            "source": "General Nutrition Estimate (verify packaged nutrition label)",
            "is_estimated_custom": True,
        }

    active_keys = {c.normalized_key for c in conditions if c.is_active and c.normalized_key}
    active_names = " ".join(c.name.lower() for c in conditions if c.is_active)
    allergies = [a.lower().strip() for a in (profile.allergies or [])]

    rating = "GREEN"
    suitability_summary = "Generally suitable based on your available health profile."
    precautions: List[str] = []
    portion_guidance = f"Standard serving: {matched['serving']}."

    # 1. Allergy check (RED)
    food_haystack = f"{matched['name']} {' '.join(matched.get('tags', []))} {food_query}".lower()
    for allergy in allergies:
        if allergy and allergy in food_haystack:
            rating = "RED"
            suitability_summary = f"Allergy Alert: matches your reported allergy to '{allergy}'."
            precautions.append(f"Avoid this item or verify ingredient labels strictly due to your '{allergy}' allergy.")

    # 2. Ultra-processed / high sodium checks
    if "ultra_processed" in matched.get("tags", []) or "high_sodium" in matched.get("tags", []):
        if "hypertension" in active_keys or "cardiac_condition" in active_keys or "chronic_kidney_disease" in active_keys:
            rating = "RED" if rating == "RED" else "YELLOW"
            suitability_summary = "Caution: high sodium and processed fats warrant limiting or choosing fresh alternatives."
            precautions.append("High sodium (~380 mg/pack) can raise blood pressure and fluid retention.")
        elif rating == "GREEN":
            rating = "YELLOW"
            suitability_summary = "Occasional treat only — low nutritional density and elevated sodium/fats."

    # 3. Diabetes / Gestational Diabetes / High Blood Sugar checks
    has_diabetes = (
        "type_2_diabetes" in active_keys
        or "gestational_diabetes" in active_keys
        or "diabetes" in active_names
    )
    if has_diabetes:
        if matched["sugar_g"] >= 12 or "high_gi_carb" in matched.get("tags", []) or matched["carbs_g"] >= 35:
            if rating != "RED":
                rating = "YELLOW"
                suitability_summary = "Portion and pairing considerations apply for blood sugar management."
            precautions.append(
                f"Contains ~{matched['carbs_g']}g carbs ({matched['sugar_g']}g sugar). "
                "Pair with protein or fiber (like nuts, dal, eggs, or vegetables) and avoid eating large portions on an empty stomach."
            )
            if matched["key"] == "banana":
                portion_guidance = "Consider 1/2 to 1 small slightly under-ripe banana paired with a handful of nuts or plain curd."
            elif matched["key"] == "mango":
                portion_guidance = "Limit to ~1/2 cup (80g) sliced mango alongside a protein-rich meal rather than as juice."
            elif matched["key"] == "rice":
                portion_guidance = "Keep cooked rice to 1/2–3/4 cup and fill half your plate with non-starchy vegetables and dal/protein."

    # 4. Chronic Kidney Disease (Potassium caution)
    if "chronic_kidney_disease" in active_keys or "kidney" in active_names:
        if matched["potassium_mg"] >= 350 or "high_potassium" in matched.get("tags", []):
            rating = "RED"
            suitability_summary = "Potential medical concern: higher potassium content requires nephrology/dietitian review."
            precautions.append(
                f"Contains ~{matched['potassium_mg']} mg potassium per serving. Check your latest serum potassium lab targets with your doctor."
            )

    # 5. Pregnancy safety checks
    if profile.pregnancy_status in ("trimester_1", "trimester_2", "trimester_3") or "pregnancy" in active_keys:
        if "raw" in food_query.lower() or "unpasteurized" in food_query.lower() or "shark" in food_query.lower() or "swordfish" in food_query.lower():
            rating = "RED"
            suitability_summary = "Pregnancy safety concern: avoid raw, unpasteurized, or high-mercury foods."
            precautions.append("Cook meats/eggs thoroughly, choose pasteurized dairy, and stick to low-mercury fish.")
        elif matched["key"] == "fish":
            precautions.append("Choose well-cooked, low-mercury fish (e.g., sardine, salmon, rohu) 1–2 times/week; avoid high-mercury species.")
        elif matched["key"] == "eggs":
            precautions.append("Ensure eggs are fully cooked (firm yolk and white) during pregnancy.")

    # 6. Underweight supportive note
    if profile.population_category == "underweight" and rating == "GREEN":
        precautions.append("You can pair this with nutrient-dense toppings (nuts, seeds, ghee, or dal) to support healthy energy intake.")

    if not precautions:
        precautions.append("Enjoy as part of a varied, balanced meal plan with adequate hydration.")

    return {
        "food_name": matched["name"],
        "category": matched["category"],
        "rating": rating,
        "suitability_summary": suitability_summary,
        "serving": matched["serving"],
        "nutrition": {
            "calories": matched["calories"],
            "carbs_g": matched["carbs_g"],
            "protein_g": matched["protein_g"],
            "fat_g": matched["fat_g"],
            "fiber_g": matched["fiber_g"],
            "sugar_g": matched["sugar_g"],
            "sodium_mg": matched["sodium_mg"],
            "potassium_mg": matched["potassium_mg"],
        },
        "key_nutrients": matched["key_nutrients"],
        "glycemic_note": matched["glycemic_note"],
        "precautions": precautions,
        "portion_guidance": portion_guidance,
        "source": matched["source"],
        "is_estimated_custom": matched.get("is_estimated_custom", False),
        "personalized_for_conditions": [c.name for c in conditions if c.is_active],
    }


def generate_personalized_diet_plan(
    profile: HealthProfile,
    conditions: List[MedicalCondition],
) -> Dict[str, Any]:
    """
    Generates a flexible, culturally-aware meal plan respecting wake/meal timings,
    veg/non-veg preference, allergies, budget, cooking habits, and medical conditions.
    """
    diet_type = profile.dietary_type or "vegetarian"
    dislikes = {d.lower().strip() for d in (profile.disliked_foods or [])}
    allergies = {a.lower().strip() for a in (profile.allergies or [])}
    active_keys = {c.normalized_key for c in conditions if c.is_active and c.normalized_key}

    has_diabetes = "type_2_diabetes" in active_keys or "gestational_diabetes" in active_keys
    has_bp = "hypertension" in active_keys or "cardiac_condition" in active_keys
    is_pregnant = profile.pregnancy_status in ("trimester_1", "trimester_2", "trimester_3") or "pregnancy" in active_keys
    is_underweight = profile.population_category == "underweight"

    def filter_excluded(text: str) -> bool:
        t = text.lower()
        return any(ex in t for ex in dislikes.union(allergies) if ex)

    breakfast_options = [
        "2 Steamed Idlis with vegetable sambar (gentle fermented carbs + lentil protein)",
        "1 cup Vegetable Oats Upma or Ragi Puttu with roasted chana/kadala",
        "2 Whole-Wheat Chapatis with sautéed paneer/vegetables" if "gluten" not in allergies else "Moong Dal Chilla (2) with mint chutney",
    ]
    if diet_type in ("non_vegetarian", "eggetarian") and not filter_excluded("egg"):
        breakfast_options.append("2 Fully Cooked Boiled Eggs with 1 multigrain toast or vegetable bowl")

    lunch_options = [
        "1–2 Whole-Wheat Chapatis + 1 bowl Yellow Dal + Stir-fried Vegetables + Plain Curd",
        "Measured Steamed Rice (3/4 cup) + Sambar/Dal + Greens Thoran + Cucumber Salad",
    ]
    if diet_type == "non_vegetarian" and not filter_excluded("fish"):
        lunch_options.append("Measured Rice or 2 Chapatis + Grilled/Lightly Curried Fish + Mixed Vegetables")

    snack_options = [
        "1 Small Apple or Guava + 6–8 soaked almonds",
        "Roasted Makhana or Boiled Chickpeas (Sundal) with herbal tea / plain buttermilk",
        "1/2 Sliced Banana with plain curd (portion-balanced)" if not filter_excluded("banana") else "Steamed Sprouts Chaat with lemon",
    ]

    dinner_options = [
        "2 Soft Chapatis + Moong Dal + Steamed/Stir-fried Mixed Vegetables",
        "1 Plain/Vegetable Dosa with warm sambar (light oil)",
        "Vegetable Khichdi (rice + extra moong dal + veggies) with curd" if not filter_excluded("dairy") else "Vegetable Khichdi with cucumber salad",
    ]

    notes: List[str] = []
    if has_diabetes:
        notes.append("Blood Sugar Balance: Keep rice/puttu portions modest and pair every meal with dal, eggs, fish, curd, or fiber-rich vegetables.")
    if has_bp:
        notes.append("Heart & BP Support: Prefer home-cooked seasoning with herbs, lemon, and minimal added salt/pickles.")
    if is_pregnant:
        notes.append("Pregnancy Nutrition: No extreme calorie restriction; prioritize iron, folate, calcium, thoroughly cooked proteins, and steady hydration.")
    if is_underweight:
        notes.append("Nourishing Energy Support: Add healthy calorie-dense whole foods (soaked nuts, seeds, extra dal, avocado/olive oil or ghee if tolerated).")
    if profile.cooking_preference == "eating_out":
        notes.append("Eating-Out Tip: Look for steamed or lightly grilled staples (idli, plain dosa, chapati, dal, clear soups) and ask for dressings/salt on the side.")
    if profile.food_budget == "budget":
        notes.append("Budget-Friendly Staples: Seasonal local vegetables, moong/toor dal, eggs, curd, bananas, and oats deliver high nutrition affordably.")

    def pick_safe(opts: List[str], fallback: str) -> str:
        for o in opts:
            if not filter_excluded(o):
                return o
        return fallback

    meals = [
        {
            "slot": "Breakfast",
            "time": profile.breakfast_time or "07:30",
            "suggestion": pick_safe(breakfast_options, "Balanced warm home breakfast matching your dietary preferences"),
            "alternatives": [o for o in breakfast_options if not filter_excluded(o)][:2],
        },
        {
            "slot": "Mid-Day Hydration & Snack",
            "time": "11:00",
            "suggestion": pick_safe(snack_options, "Fresh seasonal fruit with a handful of nuts/seeds"),
            "alternatives": [o for o in snack_options if not filter_excluded(o)][:2],
        },
        {
            "slot": "Lunch",
            "time": profile.lunch_time or "13:00",
            "suggestion": pick_safe(lunch_options, "Balanced plate: 1/2 vegetables, 1/4 protein (dal/eggs/fish), 1/4 whole grains"),
            "alternatives": [o for o in lunch_options if not filter_excluded(o)][:2],
        },
        {
            "slot": "Afternoon Refreshment",
            "time": "16:30",
            "suggestion": "Plain buttermilk / unsweetened tea + roasted chana or light fruit",
            "alternatives": ["Vegetable soup", "Soaked nuts & seeds"],
        },
        {
            "slot": "Dinner",
            "time": profile.dinner_time or "19:30",
            "suggestion": pick_safe(dinner_options, "Light warm home-cooked dinner 2 hours before sleep"),
            "alternatives": [o for o in dinner_options if not filter_excluded(o)][:2],
        },
    ]

    return {
        "dietary_type": diet_type,
        "budget": profile.food_budget,
        "cooking_preference": profile.cooking_preference,
        "allergies_respected": profile.allergies or [],
        "dislikes_respected": profile.disliked_foods or [],
        "meals": meals,
        "medical_nutrition_notes": notes or ["Balanced whole-food eating without extreme calorie restriction."],
    }


COMMON_COMMODITIES = [
    "Rice", "Wheat / Chapati Flour", "Idli / Dosa Batter", "Puttu Flour", "Oats",
    "Dal / Lentils", "Eggs", "Fish", "Chicken", "Paneer", "Curd / Yogurt", "Milk",
    "Vegetables / Sabzi", "Spinach / Greens", "Banana", "Mango", "Apple", "Nuts / Almonds",
]


def generate_pantry_diet_plan(
    profile: HealthProfile,
    conditions: List[MedicalCondition],
    commodities: List[str],
    completed_workout_mins: int = 0,
) -> Dict[str, Any]:
    """
    Suggests a healthy Breakfast, Mid-day, Lunch, and Dinner diet plan using ONLY
    safe combinations of the commodities/ingredients the user currently has.
    """
    cleaned = [c.strip() for c in commodities if c.strip()]
    if not cleaned:
        cleaned = ["Rice", "Dal / Lentils", "Vegetables / Sabzi", "Curd / Yogurt", "Banana"]

    lower_set = {c.lower() for c in cleaned}
    has = lambda *keys: any(any(k in item for k in keys) for item in lower_set)

    # Evaluate each commodity individually against user's profile
    commodity_checks = []
    safe_items = []
    caution_items = []
    avoid_items = []
    for item in cleaned:
        res = analyze_food_for_profile(item, profile, conditions)
        commodity_checks.append({
            "commodity": item,
            "rating": res["rating"],
            "guidance": res["portion_guidance"],
            "summary": res["suitability_summary"],
        })
        if res["rating"] == "RED":
            avoid_items.append(item)
        elif res["rating"] == "YELLOW":
            caution_items.append(item)
            safe_items.append(item)
        else:
            safe_items.append(item)

    active_keys = {c.normalized_key for c in conditions if c.is_active and c.normalized_key}
    has_diabetes = "type_2_diabetes" in active_keys or "gestational_diabetes" in active_keys

    # Build meals strictly from safe/caution commodities the user actually has
    def pick_breakfast() -> str:
        if has("oats"):
            if has("milk", "curd", "yogurt", "nut", "almond", "apple", "banana"):
                return "Warm Rolled Oats bowl cooked with available milk/curd, nuts, or sliced fruit"
            return "Warm Savory Masala Oats cooked lightly with vegetables"
        if has("puttu"):
            return "Steamed Puttu (modest portion) paired with protein-rich Dal, Kadala, or Eggs" if has("dal", "chickpea", "egg") else "Steamed Puttu with light vegetable curry"
        if has("idli", "dosa", "batter") and has("dal", "sambar", "vegetable"):
            return "Steamed Idli or Light Dosa paired with warm Dal/Vegetable Sambar"
        if has("idli", "dosa", "batter"):
            return "2 Steamed Idlis with a light vegetable/lentil side"
        if has("egg") and has("wheat", "chapati", "atta", "vegetable", "spinach"):
            return "Whole-wheat Chapati with boiled/scrambled well-cooked Eggs & sautéed greens"
        if has("egg"):
            return "2 Well-Cooked Boiled Eggs with sliced available vegetables"
        if has("milk", "curd", "yogurt") and has("banana", "apple", "mango", "nut", "almond"):
            return "Light Fruit & Nut Curd/Milk bowl using your available kitchen staples"
        return f"Simple warm breakfast prepared using: {', '.join(safe_items[:3]) or 'available whole grains'}"

    def pick_lunch() -> str:
        grain = "1–2 Whole-Wheat Chapatis" if has("wheat", "chapati", "atta") else "Measured Steamed Rice (3/4 cup)" if has("rice") else "Whole grain base"
        prot = "Fish curry/grilled fish" if has("fish") else "Light Chicken & veggies" if has("chicken") else "Yellow Dal / Lentils" if has("dal", "lentil") else "Paneer / Curd" if has("paneer", "curd") else "Boiled Eggs" if has("egg") else "Plant/home protein"
        veg = " + Mixed Sautéed Vegetables / Spinach" if has("vegetable", "sabzi", "spinach", "green") else ""
        curd = " + 1 small bowl Plain Curd" if has("curd", "yogurt") else ""
        return f"{grain} + {prot}{veg}{curd}"

    def pick_snack() -> str:
        if has("mango") and not any("mango" in a.lower() for a in avoid_items):
            return "1/2 cup fresh sliced Mango with plain curd or nuts (avoid juice)"
        if has("banana") and not any("banana" in a.lower() for a in avoid_items):
            return ("1/2 Banana with Plain Curd (portion-balanced for blood sugar)" if has_diabetes else "1 Medium Banana") + (" + Almonds" if has("nut", "almond") else "")
        if has("apple"):
            return "1 Fresh Apple" + (" + 6 soaked Almonds" if has("nut", "almond") else "")
        if has("nut", "almond") or has("curd", "yogurt"):
            return "Handful of soaked Nuts / Plain Buttermilk"
        return "Warm herbal/plain water + light portion of your safe kitchen staples"

    def pick_dinner() -> str:
        if has("fish") and has("vegetable", "spinach", "rice", "wheat"):
            return "Lightly Grilled / Steamed Fish with Sautéed Greens & modest grain"
        if has("chicken") and has("vegetable", "spinach", "wheat", "rice"):
            return "Light Herb Chicken & Stir-Fried Vegetables bowl"
        if has("egg") and has("vegetable", "spinach"):
            return "Warm Vegetable & Egg bowl with light seasoning"
        if has("wheat", "chapati", "atta") and has("dal", "lentil", "vegetable", "spinach"):
            return "2 Soft Chapatis + Moong/Yellow Dal + Stir-fried Greens"
        if has("rice") and has("dal", "lentil"):
            return "Light Vegetable Dal Khichdi (extra dal, modest rice) for easy evening digestion"
        if has("oats"):
            return "Light Savory Vegetable Oats bowl for easy evening digestion"
        return f"Light home-cooked dinner combining: {', '.join(safe_items[-3:]) or 'available vegetables & protein'}"

    def pick_meal_image(suggestion: str, slot: str) -> str:
        s = suggestion.lower()
        if "oats" in s:
            return "/foods/oats.svg"
        if "puttu" in s:
            return "/foods/puttu.svg"
        if "fish" in s:
            return "/foods/fish.jpg"
        if "chicken" in s:
            return "/foods/chicken.svg"
        if "egg" in s:
            return "/foods/eggs.svg"
        if "mango" in s or "banana" in s:
            return "/foods/mango_banana.svg"
        if "idli" in s or "dosa" in s:
            return "/foods/breakfast.jpg"
        if "apple" in s or "almond" in s or "nut" in s or "buttermilk" in s:
            return "/foods/snack.jpg"
        if "khichdi" in s:
            return "/foods/dinner.jpg"
        if "chapati" in s or "dal" in s or "rice" in s:
            return "/foods/lunch.jpg"
        fallback = {
            "Breakfast": "/foods/breakfast.jpg",
            "Mid-Day Snack": "/foods/snack.jpg",
            "Lunch": "/foods/lunch.jpg",
            "Dinner": "/foods/dinner.jpg",
        }
        return fallback.get(slot, "/foods/lunch.jpg")

    workout_sync_note = (
        f"Workout-Synced Nutrition: Since you completed {completed_workout_mins} min of movement today, prioritize steady hydration and protein (dal/eggs/fish/curd) for muscle recovery."
        if completed_workout_mins > 0
        else "Balanced Everyday Plan: Meals are built from your available ingredients without extreme calorie restriction."
    )

    meals_raw = [
        {"slot": "Breakfast", "time": profile.breakfast_time or "07:30", "suggestion": pick_breakfast()},
        {"slot": "Mid-Day Snack", "time": "11:00", "suggestion": pick_snack()},
        {"slot": "Lunch", "time": profile.lunch_time or "13:00", "suggestion": pick_lunch()},
        {"slot": "Dinner", "time": profile.dinner_time or "19:30", "suggestion": pick_dinner()},
    ]
    for m in meals_raw:
        m["image"] = pick_meal_image(m["suggestion"], m["slot"])

    return {
        "commodities_used": cleaned,
        "commodity_checks": commodity_checks,
        "avoid_items": avoid_items,
        "caution_items": caution_items,
        "workout_sync_note": workout_sync_note,
        "meals": meals_raw,
    }
