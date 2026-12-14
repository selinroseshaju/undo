from datetime import date
from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy.orm import Session

from database import get_db
from models import User, HealthProfile, MedicalCondition, FoodLog, DailyRoutineItem
from schemas import FoodAnalyzeRequest, PantryDietRequest
from security import get_current_user
from services.food_engine import (
    FOOD_DATABASE,
    COMMON_COMMODITIES,
    analyze_food_for_profile,
    generate_personalized_diet_plan,
    generate_pantry_diet_plan,
)

router = APIRouter(prefix="/api/food", tags=["food"])


@router.get("/catalog")
def list_food_examples():
    return {
        "items": [
            {"key": f["key"], "name": f["name"], "category": f["category"], "calories": f["calories"]}
            for f in FOOD_DATABASE
        ]
    }


@router.post("/analyze")
def analyze_food(req: FoodAnalyzeRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == current_user.id).first()
    conditions = db.query(MedicalCondition).filter(MedicalCondition.user_id == current_user.id, MedicalCondition.is_active == True).all()
    result = analyze_food_for_profile(req.food_name, profile, conditions, req.image_hint)

    db.add(FoodLog(
        user_id=current_user.id,
        food_name=result["food_name"],
        rating=result["rating"],
        analysis_json=result,
    ))
    db.commit()
    return result


@router.post("/analyze-image")
async def analyze_food_image(
    file: UploadFile = File(...),
    ocr_or_label: str = Form(""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == current_user.id).first()
    conditions = db.query(MedicalCondition).filter(MedicalCondition.user_id == current_user.id, MedicalCondition.is_active == True).all()

    fname_hint = (file.filename or "").rsplit(".", 1)[0].replace("_", " ").replace("-", " ")
    query = ocr_or_label.strip() or fname_hint or "Custom Food Image"
    result = analyze_food_for_profile(query, profile, conditions, image_hint=fname_hint)
    result["analyzed_from_image"] = file.filename
    db.add(FoodLog(
        user_id=current_user.id,
        food_name=result["food_name"],
        rating=result["rating"],
        analysis_json=result,
    ))
    db.commit()
    return result


@router.get("/history")
def food_analysis_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    logs = db.query(FoodLog).filter(FoodLog.user_id == current_user.id).order_by(FoodLog.created_at.desc()).limit(15).all()
    return {
        "logs": [
            {
                "id": l.id,
                "food_name": l.food_name,
                "rating": l.rating,
                "analysis": l.analysis_json,
                "created_at": l.created_at.isoformat() if l.created_at else None,
            }
            for l in logs
        ]
    }


@router.get("/diet-plan")
def get_diet_plan(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == current_user.id).first()
    conditions = db.query(MedicalCondition).filter(MedicalCondition.user_id == current_user.id, MedicalCondition.is_active == True).all()
    return generate_personalized_diet_plan(profile, conditions)


@router.get("/commodities")
def list_common_commodities():
    return {"commodities": COMMON_COMMODITIES}


@router.post("/pantry-diet-plan")
def build_pantry_diet(req: PantryDietRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == current_user.id).first()
    conditions = db.query(MedicalCondition).filter(MedicalCondition.user_id == current_user.id, MedicalCondition.is_active == True).all()
    today_str = date.today().isoformat()
    completed_mins = sum(
        i.duration_minutes
        for i in db.query(DailyRoutineItem).filter(
            DailyRoutineItem.user_id == current_user.id,
            DailyRoutineItem.plan_date == today_str,
            DailyRoutineItem.item_type == "exercise",
            DailyRoutineItem.status == "completed",
        ).all()
    )
    # Persist latest user pantry commodities in profile.liked_foods for next-step adaptive recommendations
    if req.commodities and profile:
        profile.liked_foods = [c.strip() for c in req.commodities if c.strip()][:20]
        db.commit()

    return generate_pantry_diet_plan(profile, conditions, req.commodities, completed_mins)
