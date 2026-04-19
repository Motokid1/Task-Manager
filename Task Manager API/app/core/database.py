# ============================================================
# app/core/database.py — SQLAlchemy Database Setup
# ============================================================
# SQLAlchemy is an ORM (Object-Relational Mapper).
# It lets you work with the database using Python classes
# instead of writing raw SQL queries.
# ============================================================

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from app.core.config import settings

# ----------------------------------------------------------
# Engine — the connection to your database
# connect_args is needed only for SQLite (not for Postgres/MySQL)
# ----------------------------------------------------------
engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False},  # SQLite-specific
)

# ----------------------------------------------------------
# SessionLocal — a factory that creates database sessions
# Each request gets its own session (connection)
# ----------------------------------------------------------
SessionLocal = sessionmaker(
    autocommit=False,  # Don't auto-save; we control when to commit
    autoflush=False,
    bind=engine,
)

# ----------------------------------------------------------
# Base — all your models (tables) will inherit from this
# ----------------------------------------------------------
class Base(DeclarativeBase):
    pass


# ----------------------------------------------------------
# get_db() — Dependency that gives each request a DB session
# Using "yield" makes it a generator; FastAPI closes it after
# ----------------------------------------------------------
def get_db():
    db = SessionLocal()
    try:
        yield db          # ← provide the session to the endpoint
    finally:
        db.close()        # ← always close after the request is done
