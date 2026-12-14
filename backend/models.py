from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default="patient")
    is_demo = Column(Boolean, default=False)
    demo_key = Column(String(80), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    profile = relationship("HealthProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")


class HealthProfile(Base):
    __tablename__ = "health_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    age = Column(Integer, nullable=True)
    sex = Column(String(40), default="prefer_not_to_say")
    height_cm = Column(Float, nullable=True)
    weight_kg = Column(Float, nullable=True)
    weight_goal = Column(String(80), default="maintain_wellness")

    population_category = Column(String(80), default="young_adult")
    pregnancy_status = Column(String(50), default="not_pregnant")
    pregnancy_notes = Column(Text, default="")
    occupation = Column(String(120), default="")
    lifestyle_summary = Column(Text, default="")
    available_exercise_minutes = Column(Integer, default=20)
    preferred_workout_time = Column(String(40), default="morning")
    activity_level = Column(String(40), default="light")

    # Physical capability assessment
    can_walk_independently = Column(Boolean, default=True)
    can_stand_few_minutes = Column(Boolean, default=True)
    can_sit_comfortably = Column(Boolean, default=True)
    can_lift_arms = Column(Boolean, default=True)
    can_bend_knees = Column(Boolean, default=True)
    can_low_impact = Column(Boolean, default=True)
    pain_during_exercise = Column(Boolean, default=False)
    doctor_restricted_activity = Column(Boolean, default=False)

    mobility_limitations = Column(JSON, default=list)
    doctor_clearance_status = Column(String(60), default="cleared")
    doctor_instructions = Column(Text, default="")

    # Diet & Daily Schedule preferences
    wake_time = Column(String(10), default="07:00")
    breakfast_time = Column(String(10), default="07:30")
    lunch_time = Column(String(10), default="13:00")
    dinner_time = Column(String(10), default="19:30")
    sleep_time = Column(String(10), default="22:00")
    dietary_type = Column(String(40), default="vegetarian")
    liked_foods = Column(JSON, default=list)
    disliked_foods = Column(JSON, default=list)
    allergies = Column(JSON, default=list)
    food_budget = Column(String(40), default="moderate")
    cooking_preference = Column(String(40), default="home_cooked")

    health_goals = Column(JSON, default=list)

    # Privacy, consent & AI configuration
    allow_external_ai_for_docs = Column(Boolean, default=False)
    allow_external_ai_for_chat = Column(Boolean, default=False)
    ai_provider_preference = Column(String(40), default="auto")
    custom_gemini_key = Column(String(255), default="")
    custom_openai_key = Column(String(255), default="")

    dark_mode = Column(Boolean, default=False)
    large_text_mode = Column(Boolean, default=False)
    routine_paused = Column(Boolean, default=False)
    onboarding_completed = Column(Boolean, default=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="profile")


class UploadedDocument(Base):
    __tablename__ = "uploaded_documents"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    filename = Column(String(255), nullable=False)
    file_type = Column(String(50), nullable=False)
    document_kind = Column(String(60), default="diagnosis_sheet")
    stored_path = Column(String(500), nullable=False)
    raw_ocr_text = Column(Text, default="")
    extraction_mode = Column(String(60), default="local_clinical_parser")
    extracted_json = Column(JSON, default=dict)
    status = Column(String(40), default="pending_confirmation")
    created_at = Column(DateTime(timezone=True), default=utcnow)


class MedicalCondition(Base):
    __tablename__ = "medical_conditions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(200), nullable=False)
    normalized_key = Column(String(120), default="")
    status = Column(String(60), default="confirmed_diagnosis")  # confirmed_diagnosis | suspected_self_reported | unclear_lab_finding
    severity = Column(String(40), default="moderate")
    diagnosed_by = Column(String(150), default="")
    diagnosis_date = Column(String(40), default="")
    symptoms = Column(JSON, default=list)
    extracted_findings = Column(JSON, default=list)
    exercise_restrictions = Column(JSON, default=list)
    dietary_considerations = Column(JSON, default=list)
    doctor_questions = Column(JSON, default=list)
    plain_explanation = Column(Text, default="")
    source_document_id = Column(Integer, ForeignKey("uploaded_documents.id", ondelete="SET NULL"), nullable=True)
    confirmed_by_user = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class ExercisePreference(Base):
    __tablename__ = "exercise_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    exercise_id = Column(String(80), nullable=False)
    category = Column(String(80), nullable=False)
    preference = Column(String(40), default="can_do")  # can_do | enjoy | difficult | cannot_do | doctor_restricted
    notes = Column(String(255), default="")
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class WorkoutPlan(Base):
    __tablename__ = "workout_plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    target_calories = Column(Float, nullable=True)
    selected_exercise_id = Column(String(80), nullable=False)
    selected_exercise_name = Column(String(150), nullable=False)
    estimated_duration_min = Column(Integer, default=15)
    estimated_reps = Column(String(120), default="")
    estimated_calories_min = Column(Float, default=0)
    estimated_calories_max = Column(Float, default=0)
    rest_period = Column(String(120), default="")
    weekly_frequency = Column(String(120), default="")
    safety_considerations = Column(JSON, default=list)
    assumptions = Column(JSON, default=list)
    alternative_used = Column(Boolean, default=False)
    alternative_reason = Column(Text, default="")
    clearance_required = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class DailyRoutineItem(Base):
    __tablename__ = "daily_routine_items"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    plan_date = Column(String(20), nullable=False)
    time_slot = Column(String(10), nullable=False)
    title = Column(String(200), nullable=False)
    item_type = Column(String(40), default="activity")  # wake | meal | exercise | hydration | medication | rest
    duration_minutes = Column(Integer, default=15)
    description = Column(Text, default="")
    status = Column(String(40), default="pending")  # pending | completed | skipped | rescheduled
    skip_reason = Column(String(255), default="")
    alternative_offered = Column(String(255), default="")
    sort_order = Column(Integer, default=0)


class DoctorAppointment(Base):
    __tablename__ = "doctor_appointments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    doctor_name = Column(String(150), nullable=False)
    specialty = Column(String(120), default="")
    hospital_name = Column(String(200), default="")
    contact_phone = Column(String(60), default="")
    appointment_date = Column(String(20), nullable=False)
    appointment_time = Column(String(15), default="10:00")
    follow_up_date = Column(String(20), default="")
    notes = Column(Text, default="")
    reminder_enabled = Column(Boolean, default=True)
    status = Column(String(40), default="upcoming")  # upcoming | completed | cancelled
    created_at = Column(DateTime(timezone=True), default=utcnow)


class MedicationReminder(Base):
    __tablename__ = "medication_reminders"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    medication_name = Column(String(200), nullable=False)
    dosage = Column(String(120), nullable=False)
    frequency = Column(String(120), default="Once daily")
    scheduled_times = Column(JSON, default=list)
    instructions = Column(Text, default="")
    prescribed_by = Column(String(150), default="")
    start_date = Column(String(20), default="")
    end_date = Column(String(20), default="")
    source_document_id = Column(Integer, ForeignKey("uploaded_documents.id", ondelete="SET NULL"), nullable=True)
    taken_today = Column(JSON, default=dict)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(20), nullable=False)  # user | assistant
    content = Column(Text, nullable=False)
    actions_taken = Column(JSON, default=list)
    safety_flag = Column(String(40), default="none")
    mode = Column(String(40), default="clinical_engine")
    created_at = Column(DateTime(timezone=True), default=utcnow)


class HealthHistoryEvent(Base):
    __tablename__ = "health_history_events"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    actor = Column(String(60), default="user")  # user | undo_ai | clinical_safety_engine
    category = Column(String(60), nullable=False)
    field_path = Column(String(120), nullable=False)
    previous_value = Column(JSON, nullable=True)
    new_value = Column(JSON, nullable=True)
    reason = Column(Text, default="")
    is_clinical_record = Column(Boolean, default=False)
    reversible = Column(Boolean, default=True)
    undone = Column(Boolean, default=False)
    verified_by_user = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class FoodLog(Base):
    __tablename__ = "food_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    food_name = Column(String(200), nullable=False)
    rating = Column(String(20), nullable=False)  # GREEN | YELLOW | RED
    analysis_json = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow)
