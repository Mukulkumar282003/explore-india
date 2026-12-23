"""Explore India API. Run from this folder: uvicorn main:app --reload"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

import config
import models  # noqa: F401  (registers all tables)
from database import Base, SessionLocal, engine
from routers import auth, bookings, destinations, site
from seed_data import seed

logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed(db)
    yield


app = FastAPI(title="Explore India API", version="1.0.0", lifespan=lifespan,
              description="Destinations, packages, authentication and bookings.")
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_origin_regex=r"https://[a-zA-Z0-9-]+(-[a-zA-Z0-9-]+)*\.vercel\.app",
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.exception_handler(SQLAlchemyError)
def database_error(_: Request, error: SQLAlchemyError):
    logger.exception("Database error", exc_info=error)
    return JSONResponse(status_code=500, content={"detail": "Something went wrong. Please try again."})


for router in (auth.router, destinations.router, destinations.packages_router, bookings.router, site.router):
    app.include_router(router)


@app.get("/api/health", tags=["Site"])
def health():
    return {"status": "ok"}
