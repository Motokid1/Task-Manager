# ============================================================
# app/core/security.py — Password hashing & JWT token logic
# ============================================================
# JWT (JSON Web Token) is a way to securely transmit info.
# After login, we give the user a token. They send this token
# with every request to prove who they are.
# ============================================================

from datetime import datetime, timedelta, timezone
from jose import JWTError, jwt
import bcrypt
from app.core.config import settings

# ----------------------------------------------------------
# Password Hashing — using bcrypt directly (NOT via passlib)
# ----------------------------------------------------------
# passlib's newer versions raise ValueError for passwords
# over 72 bytes even when you truncate before calling it.
# Solution: use the `bcrypt` library directly — full control,
# no passlib middleware causing issues.
# ----------------------------------------------------------

def hash_password(plain_password: str) -> str:
    """Hash a plain password using bcrypt. Returns a string."""
    # bcrypt works on bytes — encode the password first
    # Truncate to 72 bytes (bcrypt's hard limit)
    password_bytes = plain_password.encode("utf-8")[:72]
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password_bytes, salt)
    return hashed.decode("utf-8")   # store as string in DB


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Check if a plain password matches the stored bcrypt hash."""
    password_bytes = plain_password.encode("utf-8")[:72]
    hashed_bytes = hashed_password.encode("utf-8")
    return bcrypt.checkpw(password_bytes, hashed_bytes)


# ----------------------------------------------------------
# JWT Token Creation
# ----------------------------------------------------------
def create_access_token(data: dict) -> str:
    """
    Create a JWT token with an expiry time.

    `data` is typically {"sub": username} — 'sub' means 'subject'.
    The token is signed with our SECRET_KEY so it can't be faked.
    """
    to_encode = data.copy()

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
    to_encode.update({"exp": expire})  # Add expiry to payload

    # Encode (sign) the token
    token = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return token


# ----------------------------------------------------------
# JWT Token Decoding
# ----------------------------------------------------------
def decode_access_token(token: str) -> str | None:
    """
    Decode a JWT token and return the username (subject).
    Returns None if the token is invalid or expired.
    """
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username: str = payload.get("sub")
        return username
    except JWTError:
        return None