from pydantic import BaseModel
from app.models.task import Priority


# ----------------------------------------------------------
# TaskCreate — data needed to create a new task
# ----------------------------------------------------------
class TaskCreate(BaseModel):
    title: str
    description: str | None = None       # Optional field (default: None)
    priority: Priority = Priority.medium  # Optional, defaults to "medium"


# ----------------------------------------------------------
# TaskUpdate — data allowed when updating a task
# ALL fields are optional — user may update only some fields
# ----------------------------------------------------------
class TaskUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    completed: bool | None = None
    priority: Priority | None = None


# ----------------------------------------------------------
# TaskResponse — what we return to the user
# Includes id, completed status, and who owns it
# ----------------------------------------------------------
class TaskResponse(BaseModel):
    id: int
    title: str
    description: str | None
    completed: bool
    priority: Priority
    owner_id: int

    model_config = {"from_attributes": True}
