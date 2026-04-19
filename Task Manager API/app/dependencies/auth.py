# "Dependency Injection" is one of FastAPI's most powerful features.
# Instead of repeating "check if user is logged in" in every endpoint,
# we write it ONCE here and inject it wherever needed.
#
# FastAPI sees: `current_user: User = Depends(get_current_user)`
# and automatically runs get_current_user() before the endpoint.
# ============================================================

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.user import User

# ----------------------------------------------------------
# OAuth2PasswordBearer
# Tells FastAPI: "Look for a Bearer token in the Authorization header"
# tokenUrl is where users go to GET a token (our login endpoint)
# ----------------------------------------------------------
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def get_current_user(
    token: str = Depends(oauth2_scheme),   # Extract token from header
    db: Session = Depends(get_db),         # Get DB session
) -> User:
    """
    Dependency that:
    1. Reads the JWT token from the request header
    2. Decodes it to get the username
    3. Looks up the user in the database
    4. Returns the user (or raises 401 if invalid)

    Any endpoint that needs authentication adds:
        current_user: User = Depends(get_current_user)
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    username = decode_access_token(token)
    if username is None:
        raise credentials_exception

    user = db.query(User).filter(User.username == username).first()
    if user is None:
        raise credentials_exception

    return user
