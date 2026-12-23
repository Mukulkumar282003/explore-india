from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

import config
from database import get_db
from models import User
from schemas.user import UserRegister
from services.security import create_token, decode_token, hash_password, verify_password

bearer = HTTPBearer(auto_error=False)
# Compared against when the email is unknown, so both failures take the same time.
_DUMMY_HASH = hash_password("not-a-real-password")


def register_user(db: Session, data: UserRegister) -> User:
    duplicate = HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists")
    if db.scalar(select(User).where(User.email == data.email)):
        raise duplicate
    user = User(full_name=data.full_name, email=data.email, phone=data.phone,
                password_hash=hash_password(data.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise duplicate
    return user


def authenticate(db: Session, email: str, password: str) -> User:
    user = db.scalar(select(User).where(User.email == email))
    valid = verify_password(password, user.password_hash if user else _DUMMY_HASH)
    if not user or not valid:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password")
    return user


def issue_token(user: User) -> dict:
    token = create_token(user.id, config.SECRET_KEY, config.ACCESS_TOKEN_EXPIRE_MINUTES)
    return {"access_token": token, "token_type": "bearer", "user": user}


def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
                 db: Session = Depends(get_db)) -> User:
    user_id = decode_token(credentials.credentials, config.SECRET_KEY) if credentials else None
    user = db.get(User, user_id) if user_id else None
    if not user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Please log in to continue",
                            headers={"WWW-Authenticate": "Bearer"})
    return user
