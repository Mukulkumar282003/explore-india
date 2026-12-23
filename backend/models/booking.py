from datetime import date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base
from models.destination import Destination, Package
from models.user import User, utcnow


class Booking(Base):
    __tablename__ = "bookings"

    id: Mapped[int] = mapped_column(primary_key=True)
    booking_ref: Mapped[str] = mapped_column(String(24), unique=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    destination_id: Mapped[int] = mapped_column(ForeignKey("destinations.id"))
    package_id: Mapped[int] = mapped_column(ForeignKey("packages.id"))
    full_name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(254))
    phone: Mapped[str] = mapped_column(String(20))
    travel_date: Mapped[date] = mapped_column(Date)
    return_date: Mapped[date] = mapped_column(Date)
    travelers: Mapped[int] = mapped_column(Integer)
    special_requests: Mapped[str] = mapped_column(Text, default="")
    total_price: Mapped[int] = mapped_column(Integer)  # INR, including GST
    status: Mapped[str] = mapped_column(String(20), default="pending")
    # Payment fields, ready for a future Razorpay integration.
    payment_status: Mapped[str] = mapped_column(String(20), default="unpaid")
    razorpay_order_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    razorpay_payment_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped[User] = relationship(back_populates="bookings")
    destination: Mapped[Destination] = relationship()
    package: Mapped[Package] = relationship()

    @property
    def destination_name(self) -> str:
        return self.destination.name

    @property
    def package_title(self) -> str:
        return self.package.title
