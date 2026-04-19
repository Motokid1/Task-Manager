# A "Router" is like a mini-app that handles a group of endpoints.
# Here we handle: Register & Login
# ============================================================

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import hash_password, verify_password, create_access_token
from app.models.user import User
from app.schemas.user import UserCreate, UserResponse, Token
from app.dependencies.auth import get_current_user

# ----------------------------------------------------------
# APIRouter — groups endpoints under /auth prefix
# All routes here will be: /auth/register, /auth/login, etc.
# ----------------------------------------------------------
router = APIRouter(prefix="/auth", tags=["Authentication"])


# ============================================================
# POST /auth/register — Create a new user account
# ============================================================
@router.post(
    "/register",
    response_model=UserResponse,          # What we return
    status_code=status.HTTP_201_CREATED,  # HTTP 201 = Created
)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """
    Register a new user.

    - Checks if username/email already exists
    - Hashes the password before saving
    - Returns the created user (without password)
    """
    # Check if username already taken
    existing_user = db.query(User).filter(User.username == user_data.username).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered",
        )

    # Check if email already taken
    existing_email = db.query(User).filter(User.email == user_data.email).first()
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    # Create new user — hash the password before storing!
    new_user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=hash_password(user_data.password),
    )

    db.add(new_user)     # Stage the new record
    db.commit()          # Save to database
    db.refresh(new_user) # Refresh to get the auto-generated id

    return new_user


# ============================================================
# POST /auth/login — Login and receive a JWT token
# ============================================================
@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """
    Login with username and password.

    Uses OAuth2PasswordRequestForm — this expects form data:
      - username
      - password

    Returns a JWT access token on success.
    """
    # Find user by username
    user = db.query(User).filter(User.username == form_data.username).first()

    # Verify user exists and password is correct
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Create JWT token with the username as subject
    token = create_access_token(data={"sub": user.username})

    return {"access_token": token, "token_type": "bearer"}


# ============================================================
# GET /auth/me — Get current logged-in user info
# ============================================================
@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """
    Returns the profile of the currently logged-in user.

    🔐 Requires: Authorization Bearer token
    """
    return current_user
