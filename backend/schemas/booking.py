from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, model_validator

from schemas.common import Email, Name, Phone


class TripDetails(BaseModel):
    destination_id: int = Field(gt=0)
    package_id: int = Field(gt=0)
    travel_date: date
    return_date: date
    travelers: int = Field(ge=1, le=20)

    @model_validator(mode="after")
    def check_dates(self):
        if self.travel_date <= date.today():
            raise ValueError("Travel date must be after today")
        if self.return_date <= self.travel_date:
            raise ValueError("Return date must be after the travel date")
        if (self.return_date - self.travel_date).days > 60:
            raise ValueError("Trips can be at most 60 nights")
        return self


class BookingCreate(TripDetails):
    full_name: Name
    email: Email
    phone: Phone
    special_requests: str = Field(default="", max_length=1000)


class PriceEstimate(BaseModel):
    price_per_person: int
    travelers: int
    base_amount: int
    extra_nights: int
    extra_nights_amount: int
    gst: int
    total: int


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    booking_ref: str
    destination_id: int
    destination_name: str
    package_id: int
    package_title: str
    full_name: str
    email: str
    phone: str
    travel_date: date
    return_date: date
    travelers: int
    special_requests: str
    total_price: int
    status: str
    payment_status: str
    created_at: datetime
