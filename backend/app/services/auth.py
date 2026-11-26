import os
import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

try:
    from dotenv import load_dotenv
    _BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    load_dotenv(os.path.join(_BACKEND_DIR, ".env"))
except ImportError:
    pass

try:
    import bcrypt
except ImportError:
    bcrypt = None

try:
    import jwt
except ImportError:
    jwt = None

_PLACEHOLDER_SECRET = "replace-with-a-strong-random-secret-at-least-32-chars"
_env_secret = (os.environ.get("SKINAI_JWT_SECRET") or "").strip()
if not _env_secret or _env_secret == _PLACEHOLDER_SECRET or len(_env_secret.encode("utf-8")) < 32:
    JWT_SECRET = secrets.token_urlsafe(48)
    print(
        "⚠️ [Auth] SKINAI_JWT_SECRET missing/placeholder/too short; generated ephemeral runtime secret. "
        "Set a >=32-char SKINAI_JWT_SECRET in backend/.env to persist sessions across restarts."
    )
else:
    JWT_SECRET = _env_secret

JWT_ALGORITHM = "HS256"
JWT_EXPIRE_DAYS = 7
MEDIA_TOKEN_EXPIRE_MINUTES = 30

security_scheme = HTTPBearer(auto_error=False)


def _legacy_sha256(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def hash_password(password: str) -> str:
    if bcrypt is None:
        raise RuntimeError("bcrypt is not installed. Run: pip install bcrypt PyJWT")
    raw_pw = password.encode("utf-8")
    if len(raw_pw) > 72:
        raise ValueError("Password cannot exceed 72 bytes.")
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(raw_pw, salt).decode("utf-8")


def verify_password(plain_password: str, stored_hash: str) -> tuple[bool, bool]:
    """Returns (is_valid, needs_rehash). Auto-migrates legacy SHA-256 hashes on login."""
    if not stored_hash or not plain_password:
        return False, False

    if stored_hash.startswith("$2a$") or stored_hash.startswith("$2b$") or stored_hash.startswith("$2y$"):
        if bcrypt is None:
            raise RuntimeError("bcrypt is not installed. Run: pip install bcrypt PyJWT")
        raw_pw = plain_password.encode("utf-8")
        if len(raw_pw) > 72:
            return False, False
        try:
            ok = bcrypt.checkpw(raw_pw, stored_hash.encode("utf-8"))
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
        "tv": int(user.get("token_version", 0)),
        "purpose": "access",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(days=JWT_EXPIRE_DAYS)).timestamp()),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def create_media_token(user_id: int, rel_path: str, expires_minutes: int = MEDIA_TOKEN_EXPIRE_MINUTES) -> str:
    """Create a short-lived signed token scoped to a single media path for <img> and PDF export."""
    if jwt is None:
        raise RuntimeError("PyJWT is not installed. Run: pip install bcrypt PyJWT")
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "purpose": "media",
        "path": rel_path.lstrip("/"),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=expires_minutes)).timestamp()),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def verify_media_token(token: str, expected_rel_path: str) -> int:
    """Verify a scoped media token against the requested relative media path."""
    if jwt is None:
        raise RuntimeError("PyJWT is not installed. Run: pip install bcrypt PyJWT")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Media token expired.")
    except jwt.PyJWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid media token.")

    if payload.get("purpose") != "media":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid token scope for media.")
    if payload.get("path") != expected_rel_path.lstrip("/"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Media token path mismatch.")
    try:
        return int(payload["sub"])
    except (KeyError, TypeError, ValueError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid media token subject.")


def decode_access_token(token: str) -> dict:
    if jwt is None:
        raise RuntimeError("PyJWT is not installed. Run: pip install bcrypt PyJWT")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("purpose") != "access":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token scope for API authentication.",
            )
        return {
            "id": int(payload["sub"]),
            "email": payload.get("email", ""),
            "role": payload.get("role", "Patient / Client"),
            "token_version": int(payload.get("tv", 0)),
        }
    except HTTPException:
        raise
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please sign in again.",
        )
    except (jwt.PyJWTError, KeyError, TypeError, ValueError):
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
