"""Unit tests for pricing, security and validation (no server or database needed).
Run from backend/:  python -m unittest discover -s tests -v
"""
import sys
import unittest
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from pydantic import ValidationError  # noqa: E402

from schemas.booking import BookingCreate  # noqa: E402
from schemas.user import UserRegister  # noqa: E402
from services.pricing import estimate_price  # noqa: E402
from services.security import create_token, decode_token, hash_password, verify_password  # noqa: E402

START = date.today() + timedelta(days=30)
SECRET = "unit-test-secret-key-that-is-long-enough"


class PricingTests(unittest.TestCase):
    def test_base_price_plus_gst(self):
        price = estimate_price(10000, 4, START, START + timedelta(days=4), 2)
        self.assertEqual((price["base_amount"], price["gst"], price["total"]), (20000, 1000, 21000))

    def test_extra_nights(self):
        price = estimate_price(10000, 4, START, START + timedelta(days=6), 2)
        self.assertEqual((price["extra_nights"], price["extra_nights_amount"], price["total"]), (2, 6000, 27300))

    def test_trip_shorter_than_package(self):
        with self.assertRaises(ValueError):
            estimate_price(10000, 4, START, START + timedelta(days=2), 1)


class SecurityTests(unittest.TestCase):
    def test_password_is_hashed_and_verified(self):
        stored = hash_password("Secret123")
        self.assertNotIn("Secret123", stored)
        self.assertNotEqual(stored, hash_password("Secret123"))
        self.assertTrue(verify_password("Secret123", stored))
        self.assertFalse(verify_password("secret123", stored))
        self.assertFalse(verify_password("Secret123", "garbage"))

    def test_tokens(self):
        token = create_token(7, SECRET, 5)
        self.assertEqual(decode_token(token, SECRET), 7)
        self.assertIsNone(decode_token(token, SECRET[::-1]))
        self.assertIsNone(decode_token(create_token(7, SECRET, -1), SECRET))


class SchemaTests(unittest.TestCase):
    user = {"full_name": "Asha Rao", "email": "Asha@Example.com", "phone": "+91 98765 43210", "password": "Secret123"}
    booking = {"destination_id": 1, "package_id": 1, "travelers": 2, "travel_date": START,
               "return_date": START + timedelta(days=4), "full_name": "Asha Rao",
               "email": "asha@example.com", "phone": "9876543210"}

    def test_valid_input_is_normalised(self):
        user = UserRegister(**self.user)
        self.assertEqual((user.email, user.phone), ("asha@example.com", "+919876543210"))
        BookingCreate(**self.booking)

    def test_bad_user_input(self):
        for change in ({"email": "nope"}, {"phone": "123"}, {"password": "password"}, {"full_name": " "}):
            with self.subTest(change), self.assertRaises(ValidationError):
                UserRegister(**{**self.user, **change})

    def test_bad_booking_input(self):
        for change in ({"travel_date": date.today()}, {"return_date": START}, {"travelers": 0},
                       {"travelers": 21}, {"special_requests": "x" * 1001}):
            with self.subTest(change), self.assertRaises(ValidationError):
                BookingCreate(**{**self.booking, **change})


if __name__ == "__main__":
    unittest.main()
