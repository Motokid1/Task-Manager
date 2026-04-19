from sqlalchemy import Integer, String, Boolean, ForeignKey, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship
import enum
from app.core.database import Base


# ----------------------------------------------------------
# Enum for task priority — only these values are allowed
# ----------------------------------------------------------
class Priority(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"


class Task(Base):
    __tablename__ = "tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str] = mapped_column(String(500), nullable=True)
    completed: Mapped[bool] = mapped_column(Boolean, default=False)
    priority: Mapped[Priority] = mapped_column(
        SAEnum(Priority), default=Priority.medium
    )

    # ----------------------------------------------------------
    # Foreign Key — links each task to a user
    # This stores the user's id in the tasks table
    # ----------------------------------------------------------
    owner_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"))

    # Relationship — lets us do task.owner to get the User object
    owner: Mapped["User"] = relationship("User", back_populates="tasks")
