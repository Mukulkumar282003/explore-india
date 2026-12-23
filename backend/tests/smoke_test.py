"""End-to-end API check against a RUNNING server (standard library only).
  python tests/smoke_test.py [http://localhost:8000]
It creates two throwaway accounts and one booking in the server's database.
"""
import json
import sys
import time
import urllib.error
import urllib.request
from datetime import date, timedelta

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000"
failures = []


def call(method, path, body=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = urllib.request.Request(BASE + path, method=method, headers=headers,
                                     data=json.dumps(body).encode() if body else None)
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as error:
        raw = error.read()
        try:
            return error.code, json.loads(raw)
        except ValueError:
            return error.code, raw.decode(errors="replace")


def check(name, result, expected):
    ok = result[0] == expected
    print(f"{'PASS' if ok else 'FAIL'}  {name} (HTTP {result[0]})")
    if not ok:
        failures.append(name)
        print("      ", result[1])
    return result[1]


stamp = int(time.time())
account = {"full_name": "Smoke Test", "email": f"smoke{stamp}@example.com",
           "phone": "9876543210", "password": "Secret123"}

check("health", call("GET", "/api/health"), 200)
destinations = check("list destinations", call("GET", "/api/destinations"), 200)
assert len(destinations) >= 20, "expected at least 20 destinations"
found = check("search", call("GET", "/api/destinations/search?q=kerala"), 200)
assert any(d["name"] == "Kerala" for d in found), "search did not find Kerala"
detail = check("destination detail", call("GET", f"/api/destinations/{destinations[0]['id']}"), 200)
check("unknown destination", call("GET", "/api/destinations/999999"), 404)
check("list packages", call("GET", "/api/packages"), 200)

registered = check("register", call("POST", "/api/auth/register", account), 201)
token = registered["access_token"]
check("duplicate register", call("POST", "/api/auth/register", account), 409)
check("weak password", call("POST", "/api/auth/register", {**account, "password": "short"}), 422)
check("login", call("POST", "/api/auth/login", {"email": account["email"], "password": "Secret123"}), 200)
check("wrong password", call("POST", "/api/auth/login", {"email": account["email"], "password": "Wrong1234"}), 401)
check("profile", call("GET", "/api/auth/profile", token=token), 200)
check("profile without token", call("GET", "/api/auth/profile"), 401)

package = detail["packages"][0]
start = date.today() + timedelta(days=30)
trip = {"destination_id": detail["id"], "package_id": package["id"], "travelers": 2,
        "travel_date": start.isoformat(), "return_date": (start + timedelta(days=package["nights"])).isoformat()}
booking = {**trip, "full_name": "Smoke Test", "email": account["email"], "phone": "9876543210",
           "special_requests": "Window seat"}

quote = check("estimate", call("POST", "/api/bookings/estimate", trip), 200)
check("booking without login", call("POST", "/api/bookings", booking), 401)
check("past travel date", call("POST", "/api/bookings", {**booking, "travel_date": "2020-01-01"}, token), 422)
created = check("create booking", call("POST", "/api/bookings", booking, token), 201)
assert created["total_price"] == quote["total"], "stored price differs from estimate"
mine = check("my bookings", call("GET", "/api/bookings/my-bookings", token=token), 200)
assert mine[0]["booking_ref"] == created["booking_ref"]
check("get booking", call("GET", f"/api/bookings/{created['booking_ref']}", token=token), 200)

other = check("second user", call("POST", "/api/auth/register", {**account, "email": f"other{stamp}@example.com"}), 201)
check("other user cannot read it", call("GET", f"/api/bookings/{created['booking_ref']}", token=other["access_token"]), 404)
check("newsletter", call("POST", "/api/newsletter", {"email": account["email"]}), 201)
check("contact", call("POST", "/api/contact", {"name": "Smoke Test", "email": account["email"],
                                               "subject": "Hello", "message": "Testing the contact form."}), 201)
check("API docs schema", call("GET", "/openapi.json"), 200)

print(f"\n{len(failures)} failure(s)" if failures else "\nAll checks passed.")
sys.exit(1 if failures else 0)
