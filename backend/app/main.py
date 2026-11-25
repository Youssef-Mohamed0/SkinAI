from typing import Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from app.services.ai_pipeline import ai_pipeline
from app.services.skincare_pipeline import skincare_advisor
from app.services.auth import create_access_token, get_current_user
from app.services.database import (
    UPLOADS_DIR,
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

app = FastAPI(
    title="SkinAI Medvolve Engine API",
    description="Multi-User Dual AI Model Pipeline + AI SkinCare & Acne Advisor (v4 + JWT)",
    version="2.5.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=UPLOADS_DIR), name="uploads")


class RegisterRequest(BaseModel):
    full_name: str
    email: str
    password: str
    role: Optional[str] = "Patient / Client"


class LoginRequest(BaseModel):
    email: str
    password: str


class ProfileUpdateRequest(BaseModel):
    user_id: Optional[int] = None
    full_name: str
    email: str
    current_password: str
    new_password: Optional[str] = None


@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "SkinAI Multi-User & SkinCare API v2.5 (JWT Secured)",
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


@app.post("/api/v1/auth/register")
def api_register(req: RegisterRequest):
    if not req.full_name.strip() or not req.email.strip() or len(req.password) < 4:
        raise HTTPException(
            status_code=400,
            detail="Please provide a valid name, email, and password (min 4 chars).",
        )
    try:
        user = register_user(req.full_name, req.email, req.password, req.role or "Patient / Client")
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
    current_user: dict = Depends(get_current_user),
):
    if not req.current_password:
        raise HTTPException(status_code=400, detail="Current password is required to save changes.")
    try:
        updated = update_user_profile(
            user_id=current_user["id"],
            full_name=req.full_name,
            email=req.email,
            current_password=req.current_password,
            new_password=req.new_password,
        )
        return {"success": True, "user": updated}
    except PermissionError as e:
        raise HTTPException(status_code=401, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@app.post("/api/v1/analyze")
async def analyze_image(
    file: UploadFile = File(...),
    patient_tag: str = Form("General Scan"),
    body_site: str = Form("Unspecified"),
    current_user: dict = Depends(get_current_user),
):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be a valid image (JPG/PNG).")

    try:
        image_bytes = await file.read()
        results = ai_pipeline.analyze_lesion(image_bytes)

        record_id = save_analysis_record(
            filename=file.filename,
            results=results,
            original_b64=results.get("original_image_base64"),
            patient_tag=patient_tag,
            body_site=body_site,
            user_id=current_user["id"],
        )

        return {
            "success": True,
            "record_id": record_id,
            "filename": file.filename,
            "patient_tag": patient_tag,
            "body_site": body_site,
            "analysis": results,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing image analysis: {str(e)}")


@app.get("/api/v1/history")
def fetch_history(current_user: dict = Depends(get_current_user)):
    return {
        "success": True,
        "history": get_all_history(user_id=current_user["id"]),
    }


@app.get("/api/v1/stats")
def fetch_stats(current_user: dict = Depends(get_current_user)):
    return {
        "success": True,
        "stats": get_dashboard_stats(user_id=current_user["id"]),
    }


@app.delete("/api/v1/history/{record_id}")
def remove_record(record_id: int, current_user: dict = Depends(get_current_user)):
    deleted = delete_history_record(record_id, user_id=current_user["id"])
    if not deleted:
        raise HTTPException(status_code=404, detail="Record not found")
    return {"success": True, "deleted_id": record_id}


@app.post("/api/v1/skincare/analyze")
async def analyze_skincare(
    file: UploadFile = File(...),
    skin_type: str = Form("Oily"),
    main_concern: str = Form("Auto-Detect"),
    current_user: dict = Depends(get_current_user),
):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be a valid image (JPG/PNG).")
    try:
        image_bytes = await file.read()
        report = skincare_advisor.analyze_skin_condition(
            image_bytes=image_bytes,
            skin_type=skin_type,
            main_concern=main_concern,
        )
        record_id, timestamp = save_skincare_record(
            user_id=current_user["id"],
            filename=file.filename,
            report=report,
        )
        return {
            "success": True,
            "record_id": record_id,
            "timestamp": timestamp,
            "filename": file.filename,
            "skincare_report": report,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error analyzing skin care image: {str(e)}")


@app.get("/api/v1/skincare/history")
def fetch_skincare_history(current_user: dict = Depends(get_current_user)):
    return {
        "success": True,
        "history": get_skincare_history(user_id=current_user["id"]),
    }


@app.delete("/api/v1/skincare/history/{record_id}")
def remove_skincare_record(record_id: int, current_user: dict = Depends(get_current_user)):
    deleted = delete_skincare_record(record_id, user_id=current_user["id"])
    if not deleted:
        raise HTTPException(status_code=404, detail="SkinCare record not found")
    return {"success": True, "deleted_id": record_id}