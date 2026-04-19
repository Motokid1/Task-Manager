# Schemas define what data looks like going IN and OUT of the API.
# They are NOT database models — they are for validation & serialization.
#
# Think of it this way:
#   Model  = how data is stored in the database
#   Schema = how data looks in the API request/response
# ============================================================

from pydantic import BaseModel, EmailStr


# ----------------------------------------------------------
# UserCreate — data required to register a new user
# Used as the request body for POST /auth/register
# ----------------------------------------------------------
class UserCreate(BaseModel):
    username: str
    email: EmailStr    # Pydantic validates this is a real email format
    password: str


# ----------------------------------------------------------
# UserResponse — data returned AFTER creating/fetching a user
# Note: password is NOT included here (never expose it!)
# ----------------------------------------------------------
class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    is_active: bool

    # orm_mode / from_attributes lets Pydantic read SQLAlchemy objects
    model_config = {"from_attributes": True}


# ----------------------------------------------------------
# Token — returned after a successful login
# ----------------------------------------------------------
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
