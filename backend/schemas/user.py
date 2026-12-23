import re
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from schemas.common import Email, Name, Phone


class UserRegister(BaseModel):
    full_name: Name
    email: Email
    phone: Phone
    password: str = Field(min_length=8, max_length=128)

    @field_validator("password")
    @classmethod
    def strong_enough(cls, value: str) -> str:
        if not re.search(r"[A-Za-z]", value) or not re.search(r"\d", value):
            raise ValueError("Password needs at least one letter and one number")
        return value


class UserLogin(BaseModel):
    email: Email
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str
    phone: str
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
