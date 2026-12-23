"""Reusable validated field types."""
import re
from typing import Annotated

from pydantic import AfterValidator, StringConstraints

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$")


def _email(value: str) -> str:
    value = value.lower()
    if not EMAIL_RE.match(value) or ".." in value:
        raise ValueError("Enter a valid email address")
    return value


def _phone(value: str) -> str:
    cleaned = re.sub(r"[\s\-()]", "", value)
    if not re.fullmatch(r"\+?\d{10,14}", cleaned):
        raise ValueError("Enter a valid phone number (10 to 14 digits)")
    return cleaned


Email = Annotated[str, StringConstraints(strip_whitespace=True, max_length=254), AfterValidator(_email)]
Phone = Annotated[str, StringConstraints(strip_whitespace=True, max_length=20), AfterValidator(_phone)]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)]
