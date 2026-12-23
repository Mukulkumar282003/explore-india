from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from database import get_db
from models import Destination, Package
from schemas.destination import DestinationDetail, DestinationSummary, PackageOut

router = APIRouter(prefix="/api/destinations", tags=["Destinations"])
packages_router = APIRouter(prefix="/api/packages", tags=["Packages"])


@router.get("", response_model=list[DestinationSummary])
def list_destinations(region: str | None = None, db: Session = Depends(get_db)):
    query = select(Destination).order_by(Destination.id)
    if region:
        query = query.where(Destination.region == region)
    return db.scalars(query).all()


# Declared before /{destination_id} so "search" is not read as an id.
@router.get("/search", response_model=list[DestinationSummary])
def search(q: str = Query(min_length=1, max_length=60), db: Session = Depends(get_db)):
    term = q.strip().replace("\\", "\\\\").replace("%", r"\%").replace("_", r"\_")
    pattern = f"%{term}%"
    columns = (Destination.name, Destination.state, Destination.region, Destination.short_description)
    query = select(Destination).where(or_(*[c.ilike(pattern, escape="\\") for c in columns]))
    return db.scalars(query.order_by(Destination.id)).all()


@router.get("/{destination_id}", response_model=DestinationDetail)
def get_destination(destination_id: int, db: Session = Depends(get_db)):
    destination = db.get(Destination, destination_id)
    if not destination:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Destination not found")
    return destination


@packages_router.get("", response_model=list[PackageOut])
def list_packages(category: str | None = None, destination_id: int | None = None,
                  db: Session = Depends(get_db)):
    query = select(Package).order_by(Package.price)
    if category:
        query = query.where(Package.category == category)
    if destination_id:
        query = query.where(Package.destination_id == destination_id)
    return db.scalars(query).all()
