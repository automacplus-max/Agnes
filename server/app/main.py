from uuid import UUID

from fastapi import Depends, FastAPI, Header, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from .auth import current_user, get_db
from .config import settings
from .db import engine
from .models import Conversation, Message, User
from .provider import generate_reply
from .schemas import ChatRequest, ChatResponse, ConversationResponse, LoginRequest, MessageResponse, RegisterRequest, TokenResponse
from .security import create_access_token, hash_password, verify_password

app = FastAPI(
    title="Agnes API",
    version="0.2.0",
    description="Private backend, authentication, and persistent conversations for Agnes.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["tauri://localhost", "http://tauri.localhost", "https://tauri.localhost", "http://localhost:1420"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Agnes-Setup-Key"],
)


@app.get("/health", tags=["system"])
def health() -> dict[str, str]:
    return {"status": "ok", "service": "agnes-api"}


@app.get("/ready", tags=["system"])
def ready() -> dict[str, str]:
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "ready", "database": "connected"}


@app.post("/auth/register", response_model=TokenResponse, tags=["authentication"])
def register(
    payload: RegisterRequest,
    x_agnes_setup_key: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> TokenResponse:
    if not settings.registration_key or payload.setup_key != settings.registration_key or x_agnes_setup_key != settings.registration_key:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="La clave de configuración no es válida.")
    email = payload.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ya existe una cuenta con ese correo.")
    user = User(email=email, password_hash=hash_password(payload.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return TokenResponse(access_token=create_access_token(user.id))


@app.post("/auth/login", response_model=TokenResponse, tags=["authentication"])
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Correo o contraseña incorrectos.")
    return TokenResponse(access_token=create_access_token(user.id))


@app.get("/auth/me", tags=["authentication"])
def me(user: User = Depends(current_user)) -> dict[str, str]:
    return {"id": str(user.id), "email": user.email}


@app.get("/conversations", response_model=list[ConversationResponse], tags=["memory"])
def list_conversations(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return db.scalars(
        select(Conversation).where(Conversation.user_id == user.id).order_by(Conversation.updated_at.desc()).limit(100)
    ).all()


@app.get("/conversations/{conversation_id}/messages", response_model=list[MessageResponse], tags=["memory"])
def list_messages(conversation_id: UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    conversation = db.scalar(
        select(Conversation).where(Conversation.id == conversation_id, Conversation.user_id == user.id)
    )
    if conversation is None:
        raise HTTPException(status_code=404, detail="Conversación no encontrada.")
    return db.scalars(
        select(Message).where(Message.conversation_id == conversation.id).order_by(Message.created_at.asc()).limit(500)
    ).all()


@app.post("/chat", response_model=ChatResponse, tags=["intelligence"])
async def chat(payload: ChatRequest, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if payload.conversation_id:
        conversation = db.scalar(
            select(Conversation).where(Conversation.id == payload.conversation_id, Conversation.user_id == user.id)
        )
        if conversation is None:
            raise HTTPException(status_code=404, detail="Conversación no encontrada.")
    else:
        title = payload.message.strip().replace("\\n", " ")[:80] or "Nueva conversación"
        conversation = Conversation(user_id=user.id, title=title)
        db.add(conversation)
        db.flush()

    history_rows = db.scalars(
        select(Message).where(Message.conversation_id == conversation.id).order_by(Message.created_at.desc()).limit(20)
    ).all()
    history = [{"role": row.role, "content": row.content} for row in reversed(history_rows)]
    history.append({"role": "user", "content": payload.message.strip()})

    reply = await generate_reply(history)
    user_message = Message(conversation_id=conversation.id, role="user", content=payload.message.strip())
    assistant_message = Message(conversation_id=conversation.id, role="assistant", content=reply)
    conversation.updated_at = func.now()\n    db.add_all([user_message, assistant_message])
    db.commit()
    db.refresh(assistant_message)
    db.refresh(conversation)

    return ChatResponse(
        conversation_id=conversation.id,
        message=MessageResponse(
            id=assistant_message.id,
            role=assistant_message.role,
            content=assistant_message.content,
            created_at=assistant_message.created_at,
        ),
        reply=reply,
    )
