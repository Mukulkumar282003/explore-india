from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from database import get_db
from models import User
from schemas.booking import BookingCreate, BookingOut, PriceEstimate, TripDetails
from services import booking_service
from services.auth_service import current_user

router = APIRouter(prefix="/api/bookings", tags=["Bookings"])


@router.post("/estimate", response_model=PriceEstimate)
def estimate(trip: TripDetails, db: Session = Depends(get_db)):
    return booking_service.quote(db, trip)


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create(data: BookingCreate, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return booking_service.create_booking(db, user, data)


@router.get("/my-bookings", response_model=list[BookingOut])
def my_bookings(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return booking_service.list_bookings(db, user)


@router.get("/{booking_ref}", response_model=BookingOut)
def get_one(booking_ref: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return booking_service.get_booking(db, user, booking_ref)
