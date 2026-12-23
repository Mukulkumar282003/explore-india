"""Price rules. The server is the only place a price is calculated."""
from datetime import date

GST_RATE = 0.05
EXTRA_NIGHT_FACTOR = 0.6  # an extra night costs 60% of the package's average night


def estimate_price(price_per_person: int, package_nights: int, travel_date: date,
                   return_date: date, travelers: int) -> dict:
    nights = (return_date - travel_date).days
    if nights < package_nights:
        raise ValueError(f"This package needs at least {package_nights} nights")
    extra_nights = nights - package_nights
    night_rate = round(price_per_person / max(package_nights, 1) * EXTRA_NIGHT_FACTOR)
    base_amount = price_per_person * travelers
    extra_amount = night_rate * extra_nights * travelers
    gst = round((base_amount + extra_amount) * GST_RATE)
    return {
        "price_per_person": price_per_person,
        "travelers": travelers,
        "base_amount": base_amount,
        "extra_nights": extra_nights,
        "extra_nights_amount": extra_amount,
        "gst": gst,
        "total": base_amount + extra_amount + gst,
    }
