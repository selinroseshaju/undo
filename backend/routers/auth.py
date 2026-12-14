import re
import secrets
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from database import get_db
from models import User, HealthProfile, HealthHistoryEvent
from schemas import RegisterRequest, LoginRequest, DemoLoginRequest
from security import hash_password, verify_password, create_access_token, get_current_user
from services.adaptive_engine import rebuild_daily_routine

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "is_demo": user.is_demo,
        "demo_key": user.demo_key,
    }


@router.post("/register")
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    clean_name = req.full_name.strip()
    if req.email and req.email.strip():
        email = req.email.strip().lower()
        if db.query(User).filter(User.email == email).first():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email is already registered.")
    else:
        # Allow registering cleanly with just Name + Password
        if db.query(User).filter(func.lower(User.full_name) == clean_name.lower()).first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This name is already registered. Please sign in with your password.",
            )
        slug = re.sub(r"[^a-z0-9]+", ".", clean_name.lower()).strip(".") or "user"
        email = f"{slug}.{secrets.token_hex(3)}@undo.local"

    user = User(
        email=email,
        full_name=clean_name,
        password_hash=hash_password(req.password),
        role="patient",
        is_demo=False,
    )
    db.add(user)
    db.flush()

    profile = HealthProfile(user_id=user.id, onboarding_completed=False)
    db.add(profile)
    db.add(HealthHistoryEvent(
        user_id=user.id,
        actor="user",
        category="profile",
        field_path="account_created",
        previous_value=None,
        new_value={"full_name": clean_name, "email": email},
        reason="Account registered",
        is_clinical_record=False,
        reversible=False,
    ))
    db.commit()
    db.refresh(user)
    rebuild_daily_routine(db, user.id)
    token = create_access_token(user.id, user.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _serialize_user(user),
        "onboarding_completed": False,
    }


@router.post("/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    ident = (req.identifier or req.email or "").strip().lower()
    if not ident:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Please enter your name or email.")
    user = (
        db.query(User)
        .filter((func.lower(User.email) == ident) | (func.lower(User.full_name) == ident))
        .first()
    )
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid name/email or password.")
    profile = db.query(HealthProfile).filter(HealthProfile.user_id == user.id).first()
    token = create_access_token(user.id, user.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _serialize_user(user),
        "onboarding_completed": bool(profile.onboarding_completed) if profile else False,
    }


@router.post("/demo-login")
def demo_login(req: DemoLoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.demo_key == req.demo_key, User.is_demo == True).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Demo profile not found.")
    token = create_access_token(user.id, user.email)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user), "onboarding_completed": True}


@router.get("/me")
def me(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)


@router.delete("/account")
def delete_account(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.is_demo:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Shared demonstration profiles cannot be permanently deleted; register a personal account to test account deletion.",
        )
    db.delete(current_user)
    db.commit()
    return {"deleted": True, "message": "Your account and all personal medical records have been permanently deleted."}
