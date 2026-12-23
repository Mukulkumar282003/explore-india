from pydantic import BaseModel, Field

from schemas.common import Email, Name


class NewsletterIn(BaseModel):
    email: Email


class ContactIn(BaseModel):
    name: Name
    email: Email
    subject: str = Field(min_length=3, max_length=150)
    message: str = Field(min_length=10, max_length=2000)


class MessageOut(BaseModel):
    message: str
