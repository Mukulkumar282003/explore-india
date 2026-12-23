from sqlalchemy import JSON, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class Destination(Base):
    __tablename__ = "destinations"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(60), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(80), index=True)
    state: Mapped[str] = mapped_column(String(80))
    region: Mapped[str] = mapped_column(String(20), index=True)
    short_description: Mapped[str] = mapped_column(String(240))
    overview: Mapped[str] = mapped_column(Text)
    starting_price: Mapped[int] = mapped_column(Integer)
    rating: Mapped[float] = mapped_column(Float)
    best_time: Mapped[str] = mapped_column(String(160))
    image: Mapped[str] = mapped_column(String(300))
    gallery: Mapped[list] = mapped_column(JSON)
    experiences: Mapped[list] = mapped_column(JSON)
    attractions: Mapped[list] = mapped_column(JSON)
    activities: Mapped[list] = mapped_column(JSON)
    tips: Mapped[list] = mapped_column(JSON)
    stays: Mapped[list] = mapped_column(JSON)
    budget: Mapped[list] = mapped_column(JSON)

    packages: Mapped[list["Package"]] = relationship(back_populates="destination", order_by="Package.price")


class Package(Base):
    __tablename__ = "packages"

    id: Mapped[int] = mapped_column(primary_key=True)
    destination_id: Mapped[int] = mapped_column(ForeignKey("destinations.id"), index=True)
    title: Mapped[str] = mapped_column(String(120))
    category: Mapped[str] = mapped_column(String(30), index=True)
    days: Mapped[int] = mapped_column(Integer)
    price: Mapped[int] = mapped_column(Integer)  # INR per person
    image: Mapped[str] = mapped_column(String(300))
    inclusions: Mapped[list] = mapped_column(JSON)
    itinerary: Mapped[list] = mapped_column(JSON)

    destination: Mapped[Destination] = relationship(back_populates="packages")

    @property
    def nights(self) -> int:
        return self.days - 1

    @property
    def destination_name(self) -> str:
        return self.destination.name
