from pydantic import BaseModel, ConfigDict


class PackageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    destination_id: int
    destination_name: str
    title: str
    category: str
    days: int
    nights: int
    price: int
    image: str
    inclusions: list[str]
    itinerary: list[str]


class DestinationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    state: str
    region: str
    short_description: str
    starting_price: int
    rating: float
    image: str
    experiences: list[str]


class DestinationDetail(DestinationSummary):
    overview: str
    best_time: str
    gallery: list[str]
    attractions: list[str]
    activities: list[str]
    tips: list[str]
    stays: list[dict[str, str]]
    budget: list[dict[str, str]]
    packages: list[PackageOut]
