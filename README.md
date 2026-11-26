# SkinAI — Dual-Track Dermatology AI Platform

[https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white]
[https://img.shields.io/badge/FastAPI-0.100+-009688?logo=fastapi&logoColor=white]
[https://img.shields.io/badge/TensorFlow-Keras%20MobileNetV2-FF6F00?logo=tensorflow&logoColor=white]
[https://img.shields.io/badge/React-18%20%2B%20TypeScript-61DAFB?logo=react&logoColor=black]
[https://img.shields.io/badge/Auth-JWT%20%2B%20bcrypt-10B981]

> **Graduation Project:** *SkinAI: Dual-Track Dermatology AI Platform for Skin Cancer Triage & Acne/SkinCare Diagnostics.*  
> Combines calibrated MobileNetV2 deep learning models, Grad-CAM visual explainability, OpenCV optical quality gates, JWT-secured FastAPI APIs, and a clinical React/TypeScript interface.

> **Clinical Disclaimer:** SkinAI is an educational and research triage assistant — **not a certified medical device** and not a substitute for an in-person evaluation by a licensed dermatologist.

---

## System Overview (Dual-Track Architecture)

| Track | Clinical Scope | Datasets | Safety & Explainability |
| :--- | :--- | :--- | :--- |
| **Track 1 — Oncology Lesion Triage** | Binary screening: `Benign` vs. `High Priority (Malignant + Pre-Malignant)` | **HAM10000** + **PAD-UFES-20** (grouped by `lesion_id` / `patient_id`) | Grad-CAM heatmaps, Temperature Scaling (`T = 1.154`), Borderline uncertain band (`±0.10`), OpenCV Image Quality Gate |
| **Track 2 — SkinCare & Acne Advisor (v4)** | 6-class facial classifier: `comedonal_acne`, `inflammatory_acne`, `dark_spots_pih`, `irritation_redness`, `clear_skin`, `other_not_in_scope` | **Skin Issues**, **MSC-6**, **ACNE04**, **DermNet** (`other_not_in_scope`) | Temperature Scaling (`T = 0.757`), Safety Abstain Gate (`0.63`), Pregnancy/Nursing Retinoid Filter, CIELAB/HSV Biomarkers |

---

## Verified Test Set Performance

### 1. Oncology Lesion Classifier (`skin_classifier.h5`)
Evaluated on **1,744 held-out test images** with zero lesion/patient leakage across splits:
- **ROC-AUC:** `88.9%` *(95% CI: 86.5% – 90.8%)*
- **Sensitivity (Recall):** `88.6%` *(HAM10000: 86.7% · PAD-UFES-20: 90.8%)*
- **Specificity:** `70.9%` · **Calibrated Threshold:** `0.454`

[docs/oncology_report.png]

### 2. SkinCare & Acne Classifier v4 (`skincare_classifier_v4.keras`)
Evaluated on **1,123 held-out test images** grouped by perceptual hash (`dhash`):
- **Overall Test Accuracy:** `83.0%` · **Macro F1:** `82.6%`
- **Selective Accuracy (@ Abstain Threshold 0.63):** `~88%` at `~84%` coverage

| Class | Test Support | Precision | Recall | F1-Score |
| :--- | :---: | :---: | :---: | :---: |
| `comedonal_acne` | 282 | 91.9% | 89.0% | **90.5%** |
| `dark_spots_pih` | 179 | 83.8% | 86.6% | **85.2%** |
| `clear_skin` | 91 | 88.1% | 81.3% | **84.6%** |
| `other_not_in_scope` | 176 | 79.9% | 83.5% | **81.7%** |
| `inflammatory_acne` | 197 | 77.4% | 76.7% | **77.0%** |
| `irritation_redness` | 198 | 76.2% | 77.8% | **77.0%** |

[docs/skincare_v4_report.png]

---

## Project Structure

- **Backend (`backend/`)**
  - `app/main.py` — FastAPI routes, JWT protection (`Depends(get_current_user)`), protected `/api/v1/media/...` serving, and `/api/v1/models/info`.
  - `app/services/ai_pipeline.py` & `app/services/quality_gate.py` — Oncology inference, temperature scaling, EXIF orientation fix, 1024px resize, and shared OpenCV Image Quality Gate.
  - `app/services/skincare_pipeline.py` — 6-class SkinCare v4 inference, safety abstain gate, pregnancy/nursing retinoid filter, CIELAB/HSV biomarkers, and localized treatment plans.
  - `app/services/gradcam.py` — Nested MobileNetV2 Grad-CAM heatmap generation with morphological saliency fallback.
  - `app/services/auth.py` & `app/services/database.py` — `bcrypt` password hashing, `PyJWT` access + scoped media tokens, WAL-mode SQLite archive, and private disk media storage.
- **Frontend (`frontend/`)**
  - **Stack:** React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide Icons.
  - `src/services/api.ts` — Typed API client with automatic JWT Bearer token handling.
  - `src/pages/LandingPage.tsx` — Dual-suite gateway (Oncology & SkinCare).
  - `src/pages/AuthPage.tsx` & `src/pages/SettingsPage.tsx` — JWT authentication & profile management.
  - `src/pages/DashboardPage.tsx`, `NewAnalysisPage.tsx`, `ResultsPage.tsx`, `HistoryPage.tsx` — Oncology lesion scanning, interactive Grad-CAM HUD, latest-15 progression trend, and printable clinical PDF export.
  - `src/pages/SkinCarePage.tsx` — 6-class facial acne/skincare scanner, biomarker bars, pregnancy/nursing retinoid safety toggle, abstain/out-of-scope alerts, and PDF routine export.
  - `src/pages/ModelCardPage.tsx` — Live AI calibration & test metrics pulled from `/api/v1/models/info`.

---

## Key API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/` | Public | Service health & loaded model status |
| `GET` | `/api/v1/models/info` | Public | Live calibration configs & evaluation metrics |
| `POST` | `/api/v1/auth/register` / `login` | Public | User registration & JWT token issuance |
| `POST` | `/api/v1/analyze` | JWT | Oncology lesion triage + Grad-CAM + Image Quality Gate |
| `POST` | `/api/v1/skincare/analyze` | JWT | 6-class SkinCare v4 analysis + biomarkers + pregnancy filter + routine |
| `GET` | `/api/v1/media/{cat}/{uid}/{file}` | JWT / Signed | Protected user scan media access |
| `GET` | `/api/v1/history` / `/api/v1/stats` | JWT | User scan archive & latest-15 progression trend |

---

## Local Setup & Run

### 1. Backend (FastAPI)
1. `cd backend`
2. `python -m venv venv`
3. `.\venv\Scripts\Activate.ps1` *(Windows PowerShell)*
4. `pip install -r requirements.txt`
5. Place trained weights (`skin_classifier.h5`, `skincare_classifier_v4.keras`) and their JSON config/metrics files inside `backend/ml_models/`.
6. `uvicorn app.main:app --reload` *(API runs at `http://127.0.0.1:8000`)*

### 2. Frontend (React + Vite)
1. `cd frontend`
2. `npm install`
3. `npm run dev` *(App runs at `http://localhost:5173`)*

---

## Author
**Youssef Mohamed Morsy** — Computer Science & AI Graduation Project.