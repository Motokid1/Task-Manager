# CRUD = Create, Read, Update, Delete
# These are the 4 fundamental operations for any resource.
#
# HTTP Method → CRUD Operation → SQL
#   POST       → Create         → INSERT
#   GET        → Read           → SELECT
#   PUT/PATCH  → Update         → UPDATE
#   DELETE     → Delete         → DELETE
# ============================================================

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.task import Task
from app.models.user import User
from app.schemas.task import TaskCreate, TaskUpdate, TaskResponse
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/tasks", tags=["Tasks"])


# ============================================================
# POST /tasks — Create a new task
# ============================================================
@router.post(
    "/",
    response_model=TaskResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_task(
    task_data: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),  # 🔐 Auth required
):
    """
    Create a new task for the logged-in user.

    🔐 Requires: Authorization Bearer token
    """
    new_task = Task(
        title=task_data.title,
        description=task_data.description,
        priority=task_data.priority,
        owner_id=current_user.id,   # Automatically link to logged-in user
    )

    db.add(new_task)
    db.commit()
    db.refresh(new_task)

    return new_task


# ============================================================
# GET /tasks — List all tasks for the logged-in user
# ============================================================
@router.get("/", response_model=list[TaskResponse])
def get_tasks(
    completed: bool | None = Query(default=None, description="Filter by completion status"),
    skip: int = Query(default=0, ge=0, description="Number of records to skip (pagination)"),
    limit: int = Query(default=10, ge=1, le=100, description="Max records to return"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get all tasks belonging to the logged-in user.

    Supports:
    - **Filtering** by `completed` status
    - **Pagination** via `skip` and `limit`

    🔐 Requires: Authorization Bearer token
    """
    # Start with a base query filtered to the current user's tasks
    query = db.query(Task).filter(Task.owner_id == current_user.id)

    # Optionally filter by completed status
    if completed is not None:
        query = query.filter(Task.completed == completed)

    # Apply pagination
    tasks = query.offset(skip).limit(limit).all()

    return tasks


# ============================================================
# GET /tasks/{task_id} — Get a single task by ID
# ============================================================
@router.get("/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: int,   # Path parameter — comes from the URL
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get a single task by its ID.

    🔐 Requires: Authorization Bearer token
    """
    task = db.query(Task).filter(
        Task.id == task_id,
        Task.owner_id == current_user.id,  # Only fetch if you own it
    ).first()

    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task with id {task_id} not found",
        )

    return task


# ============================================================
# PATCH /tasks/{task_id} — Partially update a task
# ============================================================
@router.patch("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    task_data: TaskUpdate,   # All fields optional — update only what's sent
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Update one or more fields of a task.

    Only include fields you want to change. Others stay the same.

    🔐 Requires: Authorization Bearer token
    """
    task = db.query(Task).filter(
        Task.id == task_id,
        Task.owner_id == current_user.id,
    ).first()

    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task with id {task_id} not found",
        )

    # model_dump(exclude_unset=True) returns only fields the user actually sent
    # This avoids overwriting fields with None accidentally
    update_data = task_data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(task, field, value)  # Dynamically update each field

    db.commit()
    db.refresh(task)

    return task


# ============================================================
# DELETE /tasks/{task_id} — Delete a task
# ============================================================
@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Delete a task permanently.

    Returns HTTP 204 No Content on success (no body in response).

    🔐 Requires: Authorization Bearer token
    """
    task = db.query(Task).filter(
        Task.id == task_id,
        Task.owner_id == current_user.id,
    ).first()

    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task with id {task_id} not found",
        )

    db.delete(task)
    db.commit()

    # 204 No Content — return nothing
