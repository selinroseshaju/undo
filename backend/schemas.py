from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: Optional[str] = None
    password: str = Field(..., min_length=4, max_length=128)


class LoginRequest(BaseModel):
    email: Optional[str] = None
    identifier: Optional[str] = None
    password: str


class DemoLoginRequest(BaseModel):
    demo_key: str


class ProfileUpdateRequest(BaseModel):
    age: Optional[int] = None
    sex: Optional[str] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    weight_goal: Optional[str] = None
    population_category: Optional[str] = None
    pregnancy_status: Optional[str] = None
    pregnancy_notes: Optional[str] = None
    occupation: Optional[str] = None
    lifestyle_summary: Optional[str] = None
    available_exercise_minutes: Optional[int] = None
    preferred_workout_time: Optional[str] = None
    activity_level: Optional[str] = None

    can_walk_independently: Optional[bool] = None
    can_stand_few_minutes: Optional[bool] = None
    can_sit_comfortably: Optional[bool] = None
    can_lift_arms: Optional[bool] = None
    can_bend_knees: Optional[bool] = None
    can_low_impact: Optional[bool] = None
    pain_during_exercise: Optional[bool] = None
    doctor_restricted_activity: Optional[bool] = None
    mobility_limitations: Optional[List[str]] = None
    doctor_clearance_status: Optional[str] = None
    doctor_instructions: Optional[str] = None

    wake_time: Optional[str] = None
    breakfast_time: Optional[str] = None
    lunch_time: Optional[str] = None
    dinner_time: Optional[str] = None
    sleep_time: Optional[str] = None
    dietary_type: Optional[str] = None
    liked_foods: Optional[List[str]] = None
    disliked_foods: Optional[List[str]] = None
    allergies: Optional[List[str]] = None
    food_budget: Optional[str] = None
    cooking_preference: Optional[str] = None
    health_goals: Optional[List[str]] = None

    allow_external_ai_for_docs: Optional[bool] = None
    allow_external_ai_for_chat: Optional[bool] = None
    ai_provider_preference: Optional[str] = None
    custom_gemini_key: Optional[str] = None
    custom_openai_key: Optional[str] = None

    dark_mode: Optional[bool] = None
    large_text_mode: Optional[bool] = None
    routine_paused: Optional[bool] = None
    onboarding_completed: Optional[bool] = None
    change_reason: Optional[str] = "User updated profile preferences"


class ManualConditionRequest(BaseModel):
    condition_name: str = Field(..., min_length=2, max_length=200)
    status: str = "confirmed_diagnosis"
    severity: str = "moderate"
    diagnosed_by: str = ""
    diagnosis_date: str = ""
    symptoms: List[str] = []


class ConfirmDocumentConditionRequest(BaseModel):
    document_id: int
    condition_name: str
    status: str = "confirmed_diagnosis"
    diagnosed_by: str = ""
    selected_medications: List[Dict[str, str]] = []
    confirmed_restrictions: List[str] = []


class ExercisePreferenceRequest(BaseModel):
    exercise_id: str
    category: str
    preference: str
    notes: str = ""


class BuildWorkoutRequest(BaseModel):
    exercise_id: str = "jumping_jacks"
    target_calories: Optional[float] = 100.0
    available_minutes: Optional[int] = None


class SuggestDailyWorkoutRequest(BaseModel):
    available_minutes: int = 20
    selected_exercise_ids: List[str] = []


class FoodAnalyzeRequest(BaseModel):
    food_name: str
    image_hint: str = ""


class PantryDietRequest(BaseModel):
    commodities: List[str] = []
    meal_focus: str = "full_day"


class LogHealthActivityRequest(BaseModel):
    activity_type: str  # workout | meal
    title: str
    minutes: int = 0
    calories_est: float = 0
    food_rating: str = "GREEN"
    notes: str = ""


class RoutineActionRequest(BaseModel):
    action: str
    time_slot: Optional[str] = None
    skip_reason: Optional[str] = ""


class AppointmentCreateRequest(BaseModel):
    doctor_name: str
    specialty: str = ""
    hospital_name: str = ""
    contact_phone: str = ""
    appointment_date: str
    appointment_time: str = "10:00"
    follow_up_date: str = ""
    notes: str = ""
    reminder_enabled: bool = True


class AppointmentUpdateRequest(BaseModel):
    status: Optional[str] = None
    follow_up_date: Optional[str] = None
    reminder_enabled: Optional[bool] = None
    notes: Optional[str] = None


class MedicationCreateRequest(BaseModel):
    medication_name: str
    dosage: str
    frequency: str = "Once daily"
    scheduled_times: List[str] = ["08:00"]
    instructions: str = ""
    prescribed_by: str = ""
    start_date: str = ""
    end_date: str = ""


class MedicationToggleRequest(BaseModel):
    time_slot: str
    taken: bool


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)


class VerifiedMedicalCorrectionRequest(BaseModel):
    condition_id: int
    corrected_name: Optional[str] = None
    corrected_status: Optional[str] = None
    is_active: Optional[bool] = None
    verification_note: str = Field(..., min_length=4)
