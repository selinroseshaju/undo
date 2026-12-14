from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models import User, ChatMessage
from schemas import ChatRequest
from security import get_current_user
from services.chat_service import handle_assistant_message

router = APIRouter(prefix="/api/assistant", tags=["assistant"])


@router.get("/history")
def get_chat_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    msgs = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == current_user.id)
        .order_by(ChatMessage.created_at.asc())
        .limit(60)
        .all()
    )
    return {
        "messages": [
            {
                "id": m.id,
                "role": m.role,
                "content": m.content,
                "actions_taken": m.actions_taken or [],
                "safety_flag": m.safety_flag,
                "mode": m.mode,
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in msgs
        ]
    }


@router.post("/chat")
async def post_chat(req: ChatRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return await handle_assistant_message(db, current_user.id, req.message)


@router.delete("/history")
def clear_chat_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(ChatMessage).filter(ChatMessage.user_id == current_user.id).delete()
    db.commit()
    return {"cleared": True}
