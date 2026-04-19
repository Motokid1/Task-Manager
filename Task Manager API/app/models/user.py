# A "model" in SQLAlchemy represents a database TABLE.
# Each class attribute = a column in the table.
# ============================================================

from sqlalchemy import Integer, String, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base
    
class User(Base):
    __tablename__ = "users"  # Name of the table in the database

    # ----------------------------------------------------------
    # Columns
    # Mapped[type] tells SQLAlchemy (and Python) what type it is
    # mapped_column() defines column options
    # ----------------------------------------------------------
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    username: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    email: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    # ----------------------------------------------------------
    # Relationship — one user can have many tasks
    # "back_populates" links this to Task.owner
    # ----------------------------------------------------------
    tasks: Mapped[list["Task"]] = relationship("Task", back_populates="owner")
