import os
import hashlib
from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

try:
    import bcrypt
except ImportError:
    bcrypt = None

try:
    import jwt
except ImportError:
    jwt = None

JWT_SECRET = os.environ.get("SKINAI_JWT_SECRET", "skinai-dev-secret-change-in-production-2026")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_DAYS = 7

security_scheme = HTTPBearer(auto_error=False)


def _legacy_sha256(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def hash_password(password: str) -> str:
    if bcrypt is None:
        raise RuntimeError("bcrypt is not installed. Run: pip install bcrypt PyJWT")
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, stored_hash: str) -> tuple[bool, bool]:
    """Returns (is_valid, needs_rehash). Auto-migrates legacy SHA-256 hashes on login."""
    if not stored_hash:
        return False, False

    if stored_hash.startswith("$2a$") or stored_hash.startswith("$2b$") or stored_hash.startswith("$2y$"):
        if bcrypt is None:
            raise RuntimeError("bcrypt is not installed. Run: pip install bcrypt PyJWT")
        try:
            ok = bcrypt.checkpw(plain_password.encode("utf-8"), stored_hash.encode("utf-8"))
            return ok, False
        except Exception:
            return False, False

    if _legacy_sha256(plain_password) == stored_hash:
        return True, True
    return False, False


def create_access_token(user: dict) -> str:
    if jwt is None:
        raise RuntimeError("PyJWT is not installed. Run: pip install bcrypt PyJWT")
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user["id"]),
        "email": user["email"],
        "role": user.get("role", "Patient / Client"),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(days=JWT_EXPIRE_DAYS)).timestamp()),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> dict:
    if jwt is None:
        raise RuntimeError("PyJWT is not installed. Run: pip install bcrypt PyJWT")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return {
            "id": int(payload["sub"]),
            "email": payload.get("email", ""),
            "role": payload.get("role", "Patient / Client"),
        }
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please sign in again.",
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        )


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme),
) -> dict:
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in.",
        )
    return decode_access_token(credentials.credentials)