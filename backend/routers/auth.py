import time
from collections import defaultdict, deque

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from database import get_db
from models import User
from schemas.user import TokenOut, UserLogin, UserOut, UserRegister
from services import auth_service

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

# Simple in-memory throttle (per process): 10 login attempts per minute per IP.
_attempts: dict[str, deque] = defaultdict(deque)


def throttle(request: Request) -> None:
    now = time.monotonic()
    recent = _attempts[request.client.host if request.client else "unknown"]
    while recent and now - recent[0] > 60:
        recent.popleft()
    if len(recent) >= 10:
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many attempts. Try again in a minute.")
    recent.append(now)


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(data: UserRegister, db: Session = Depends(get_db)):
    return auth_service.issue_token(auth_service.register_user(db, data))


@router.post("/login", response_model=TokenOut, dependencies=[Depends(throttle)])
def login(data: UserLogin, db: Session = Depends(get_db)):
    return auth_service.issue_token(auth_service.authenticate(db, data.email, data.password))


@router.get("/profile", response_model=UserOut)
def profile(user: User = Depends(auth_service.current_user)):
    return user
