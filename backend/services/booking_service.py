import secrets
from datetime import date

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from models import Booking, Destination, Package, User
from schemas.booking import BookingCreate, TripDetails
from services.pricing import estimate_price


def _package_for(db: Session, trip: TripDetails) -> Package:
    if not db.get(Destination, trip.destination_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Destination not found")
    package = db.get(Package, trip.package_id)
    if not package:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Package not found")
    if package.destination_id != trip.destination_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "That package is for a different destination")
    return package


def quote(db: Session, trip: TripDetails) -> dict:
    package = _package_for(db, trip)
    try:
        return estimate_price(package.price, package.nights, trip.travel_date,
                              trip.return_date, trip.travelers)
    except ValueError as error:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(error))


def create_booking(db: Session, user: User, data: BookingCreate) -> Booking:
    price = quote(db, data)
    booking = Booking(
        booking_ref=f"EI-{date.today().year}-{secrets.token_hex(4).upper()}",
        user_id=user.id,
        total_price=price["total"],
        **data.model_dump(),
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


def list_bookings(db: Session, user: User) -> list[Booking]:
    query = select(Booking).where(Booking.user_id == user.id).order_by(Booking.id.desc())
    return list(db.scalars(query))


def get_booking(db: Session, user: User, booking_ref: str) -> Booking:
    query = select(Booking).where(Booking.booking_ref == booking_ref.upper(), Booking.user_id == user.id)
    booking = db.scalar(query)
    if not booking:
        # Same answer for "missing" and "someone else's", so IDs cannot be probed.
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Booking not found")
    return booking
