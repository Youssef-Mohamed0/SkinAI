import os
import re
from typing import Literal, Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, Depends, Query
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.security import HTTPAuthorizationCredentials
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel
from app.services.ai_pipeline import ai_pipeline
from app.services.skincare_pipeline import skincare_advisor
from app.services.auth import (
    create_access_token,
    decode_access_token,
    get_current_user,
    security_scheme,
    verify_media_token,
)
from app.services.database import (
    UPLOADS_DIR,
    get_user_token_version,
    register_user,
    authenticate_user,
    update_user_profile,
    save_analysis_record,
    get_all_history,
    get_dashboard_stats,
    delete_history_record,
    save_skincare_record,
    get_skincare_history,
    delete_skincare_record,
)

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
DEFAULT_CORS_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]

_cors_env = os.environ.get("SKINAI_CORS_ORIGINS", "")
ALLOWED_ORIGINS = [o.strip() for o in _cors_env.split(",") if o.strip()] or DEFAULT_CORS_ORIGINS

app = FastAPI(
    title="SkinAI Medvolve Engine API",
    description="Multi-User Dual AI Model Pipeline + AI SkinCare & Acne Advisor (v4 + JWT)",
    version="2.6.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RegisterRequest(BaseModel):
    full_name: str
    email: str
    password: str
    role: Literal["Patient / Client", "Dermatologist / Clinician", "Medical Researcher"] = "Patient / Client"


def require_active_user(current_user: dict = Depends(get_current_user)) -> dict:
    """Verify the JWT token_version matches the user's current database version."""
    db_tv = get_user_token_version(current_user["id"])
    if db_tv is None or db_tv != current_user.get("token_version", 0):
        raise HTTPException(status_code=401, detail="Session expired or revoked. Please sign in again.")
    return current_user


class LoginRequest(BaseModel):
    email: str
    password: str


class ProfileUpdateRequest(BaseModel):
    full_name: str
    email: str
    current_password: str
    new_password: Optional[str] = None


async def _read_validated_upload(file: UploadFile) -> bytes:
    content_type = (file.content_type or "").lower()
    if not content_type.startswith("image/") or "svg" in content_type:
        raise HTTPException(status_code=400, detail="Uploaded file must be a valid raster image (JPG/PNG/WebP).")

    chunks = []
    total = 0
    while True:
        chunk = await file.read(1024 * 1024)
        if not chunk:
            break
        total += len(chunk)
        if total > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=400, detail="Image file exceeds the maximum allowed size of 10 MB.")
        chunks.append(chunk)

    data = b"".join(chunks)
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")
    return data


@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "SkinAI Multi-User & SkinCare API v2.6 (JWT Secured)",
        "models_loaded": {
            "skin_classifier": ai_pipeline.skin_model is not None,
            "skin_classifier_file": ai_pipeline.skin_model_file,
            "image_quality_gate": True,
            "skincare_classifier": skincare_advisor.model is not None,
            "skincare_classifier_file": skincare_advisor.model_file,
            "skincare_classes": skincare_advisor.class_names,
        },
    }


@app.get("/api/v1/models/info")
def get_models_info():
    return {
        "success": True,
        "oncology": {
            "loaded": ai_pipeline.skin_model is not None,
            "model_file": ai_pipeline.skin_model_file,
            "config": ai_pipeline.config,
            "metrics": ai_pipeline.metrics,
        },
        "skincare": {
            "loaded": skincare_advisor.model is not None,
            "model_file": skincare_advisor.model_file,
            "config": skincare_advisor.config,
            "metrics": skincare_advisor.metrics,
        },
    }


@app.get("/api/v1/media/{category}/{user_id}/{filename}")
def get_protected_media(
    category: str,
    user_id: int,
    filename: str,
    token: Optional[str] = Query(None),
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme),
):
    if category not in ("oncology", "skincare"):
        raise HTTPException(status_code=404, detail="Media category not found.")
    if not filename or "/" in filename or "\\" in filename or ".." in filename:
        raise HTTPException(status_code=400, detail="Invalid filename.")

    rel_path = f"{category}/{user_id}/{filename}"

    if credentials and credentials.credentials:
        current_user = decode_access_token(credentials.credentials)
        db_tv = get_user_token_version(current_user["id"])
        if db_tv is None or db_tv != current_user.get("token_version", 0):
            raise HTTPException(status_code=401, detail="Session expired or revoked. Please sign in again.")
        if current_user["id"] != user_id:
            raise HTTPException(status_code=403, detail="Access denied for this media resource.")
    elif token:
        token_uid = verify_media_token(token, rel_path)
        if token_uid != user_id:
            raise HTTPException(status_code=403, detail="Access denied for this media resource.")
    else:
        raise HTTPException(status_code=401, detail="Authentication required to access media.")

    uploads_real = os.path.realpath(UPLOADS_DIR)
    target_path = os.path.realpath(os.path.join(UPLOADS_DIR, category, str(user_id), filename))
    if not target_path.startswith(uploads_real + os.sep):
        raise HTTPException(status_code=400, detail="Invalid media path.")
    if not os.path.isfile(target_path):
        raise HTTPException(status_code=404, detail="Media file not found.")

    return FileResponse(target_path, headers={"Cache-Control": "private, no-store"})


@app.post("/api/v1/auth/register")
def api_register(req: RegisterRequest):
    email_clean = req.email.strip().lower()
    if not req.full_name.strip() or not EMAIL_REGEX.match(email_clean) or not req.password.strip() or len(req.password) < 4:
        raise HTTPException(
            status_code=400,
            detail="Please provide a valid name, email address, and password (min 4 chars).",
        )
    try:
        user = register_user(req.full_name, email_clean, req.password, req.role or "Patient / Client")
        token = create_access_token(user)
        return {"success": True, "access_token": token, "token_type": "bearer", "user": user}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/v1/auth/login")
def api_login(req: LoginRequest):
    user = authenticate_user(req.email, req.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = create_access_token(user)
    return {"success": True, "access_token": token, "token_type": "bearer", "user": user}


@app.put("/api/v1/auth/profile")
def api_update_profile(
    req: ProfileUpdateRequest,
    current_user: dict = Depends(require_active_user),
):
    email_clean = req.email.strip().lower()
    if not req.current_password:
        raise HTTPException(status_code=400, detail="Current password is required to save changes.")
    if not req.full_name.strip() or not EMAIL_REGEX.match(email_clean):
        raise HTTPException(status_code=400, detail="Please provide a valid name and email address.")
    try:
        updated = update_user_profile(
            user_id=current_user["id"],
            full_name=req.full_name,
            email=email_clean,
            current_password=req.current_password,
            new_password=req.new_password,
        )
        resp = {"success": True, "user": updated}
        if updated and req.new_password:
            resp["access_token"] = create_access_token(updated)
            resp["token_type"] = "bearer"
        return resp
    except PermissionError as e:
        raise HTTPException(status_code=401, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/v1/analyze")
async def analyze_image(
    file: UploadFile = File(...),
    patient_tag: str = Form("General Scan"),
    body_site: str = Form("Unspecified"),
    current_user: dict = Depends(require_active_user),
):
    image_bytes = await _read_validated_upload(file)
    safe_filename = os.path.basename(file.filename or "upload.jpg")

    try:
        results = await run_in_threadpool(ai_pipeline.analyze_lesion, image_bytes)
        record_id = await run_in_threadpool(
            save_analysis_record,
            filename=safe_filename,
            results=results,
            original_b64=results.get("original_image_base64"),
            patient_tag=patient_tag,
            body_site=body_site,
            user_id=current_user["id"],
        )

        return {
            "success": True,
            "record_id": record_id,
            "filename": safe_filename,
            "patient_tag": patient_tag,
            "body_site": body_site,
            "analysis": results,
        }
    except (ValueError, UnidentifiedImageError, Image.DecompressionBombError, OSError) as e:
        raise HTTPException(status_code=400, detail=f"Invalid or corrupted image file: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing image analysis: {str(e)}")


@app.get("/api/v1/history")
def fetch_history(current_user: dict = Depends(require_active_user)):
    return {
        "success": True,
        "history": get_all_history(user_id=current_user["id"]),
    }


@app.get("/api/v1/stats")
def fetch_stats(current_user: dict = Depends(require_active_user)):
    return {
        "success": True,
        "stats": get_dashboard_stats(user_id=current_user["id"]),
    }


@app.delete("/api/v1/history/{record_id}")
def remove_record(record_id: int, current_user: dict = Depends(require_active_user)):
    deleted = delete_history_record(record_id, user_id=current_user["id"])
    if not deleted:
        raise HTTPException(status_code=404, detail="Record not found")
    return {"success": True, "deleted_id": record_id}


@app.post("/api/v1/skincare/analyze")
async def analyze_skincare(
    file: UploadFile = File(...),
    skin_type: str = Form("Oily"),
    main_concern: str = Form("Auto-Detect"),
    pregnant_or_nursing: bool = Form(False),
    current_user: dict = Depends(require_active_user),
):
    image_bytes = await _read_validated_upload(file)
    safe_filename = os.path.basename(file.filename or "upload.jpg")

    try:
        report = await run_in_threadpool(
            skincare_advisor.analyze_skin_condition,
            image_bytes=image_bytes,
            skin_type=skin_type,
            main_concern=main_concern,
            pregnant_or_nursing=pregnant_or_nursing,
        )
        record_id, timestamp = await run_in_threadpool(
            save_skincare_record,
            user_id=current_user["id"],
            filename=safe_filename,
            report=report,
        )
        return {
            "success": True,
            "record_id": record_id,
            "timestamp": timestamp,
            "filename": safe_filename,
            "skincare_report": report,
        }
    except (ValueError, UnidentifiedImageError, Image.DecompressionBombError, OSError) as e:
        raise HTTPException(status_code=400, detail=f"Invalid or corrupted image file: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error analyzing skin care image: {str(e)}")


@app.get("/api/v1/skincare/history")
def fetch_skincare_history(current_user: dict = Depends(require_active_user)):
    return {
        "success": True,
        "history": get_skincare_history(user_id=current_user["id"]),
    }


@app.delete("/api/v1/skincare/history/{record_id}")
def remove_skincare_record(record_id: int, current_user: dict = Depends(require_active_user)):
    deleted = delete_skincare_record(record_id, user_id=current_user["id"])
    if not deleted:
        raise HTTPException(status_code=404, detail="SkinCare record not found")
    return {"success": True, "deleted_id": record_id}
