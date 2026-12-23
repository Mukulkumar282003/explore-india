"""Newsletter and contact form endpoints."""
from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import get_db
from models import ContactMessage, Subscriber
from schemas.enquiry import ContactIn, MessageOut, NewsletterIn

router = APIRouter(prefix="/api", tags=["Site"])


@router.post("/newsletter", response_model=MessageOut, status_code=status.HTTP_201_CREATED)
def subscribe(data: NewsletterIn, db: Session = Depends(get_db)):
    if not db.scalar(select(Subscriber).where(Subscriber.email == data.email)):
        db.add(Subscriber(email=data.email))
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
    return {"message": "You are on the list. Watch your inbox for travel ideas."}


@router.post("/contact", response_model=MessageOut, status_code=status.HTTP_201_CREATED)
def contact(data: ContactIn, db: Session = Depends(get_db)):
    db.add(ContactMessage(**data.model_dump()))
    db.commit()
    return {"message": "Thanks, we have received your message."}
