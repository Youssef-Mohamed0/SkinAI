<div align="center">

# SkinAI — Dual-Track Clinical Dermatology & DermCare AI

**Calibrated Skin Cancer Triage · Explainable Grad-CAM · 6-Class SkinCare v4 Advisor · JWT & Privacy Hardened**

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100%2B-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![TensorFlow](https://img.shields.io/badge/TensorFlow-MobileNetV2-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white)](https://www.tensorflow.org/)
[![React 18](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PyJWT](https://img.shields.io/badge/Auth-PyJWT-7C3AED?style=for-the-badge&logo=jsonwebtokens&logoColor=white)](https://pyjwt.readthedocs.io/)
[![bcrypt](https://img.shields.io/badge/Hashing-bcrypt-10B981?style=for-the-badge)](https://pypi.org/project/bcrypt/)
[![pytest](https://img.shields.io/badge/pytest-11%2F11%20Passing-22C55E?style=for-the-badge&logo=pytest&logoColor=white)](backend/test_backend.py)

*Separating pigmented lesion screening from facial acne diagnostics prevents cross-domain feature confusion — pairing dual calibrated MobileNetV2 models with OpenCV optical quality gates, interactive Grad-CAM heatmaps, CIELAB skin biomarkers, and a user-isolated clinical React workspace.*

</div>

> [!CAUTION]
> **Clinical Disclaimer:** SkinAI is an educational and research triage platform — **not a certified medical device** and not a substitute for an in-person evaluation or dermoscopy by a licensed dermatologist.

---

## Live UI Showcase

Captured at `1280×800` from the Velvet Purple Liquid Glassmorphism interface:

<table width="100%">
  <tr>
    <td width="50%" align="center">
      <img src=".github/assets/01-landing-velvet.png" alt="SkinAI Velvet Purple Liquid Glass Landing Page" width="100%" />
      <br />
      <strong>1. Dual-Track Clinical Gateway</strong>
      <br />
      <sub>Velvet Purple Liquid Glassmorphism landing overview with live calibrated telemetry cards</sub>
    </td>
    <td width="50%" align="center">
      <img src=".github/assets/02-bodymap-scan.png" alt="NewAnalysisPage with Interactive Anatomical Body-Map" width="100%" />
      <br />
      <strong>2. Interactive Anatomical Body-Map</strong>
      <br />
      <sub>Anterior/posterior SVG lesion site selector paired with drag-and-drop capture intake</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src=".github/assets/03-oncology-gradcam.png" alt="ResultsPage with Grad-CAM Wipe Slider and Radial Gauge" width="100%" />
      <br />
      <strong>3. Oncology Grad-CAM &amp; Radial Gauge</strong>
      <br />
      <sub>Interactive Grad-CAM wipe slider, calibrated threshold gauge, and OpenCV Quality Gate</sub>
    </td>
    <td width="50%" align="center">
      <img src=".github/assets/04-skincare-v4.png" alt="SkinCarePage with 6-Class Probabilities, Pregnancy-Safe Mode, and AM/PM Routine Timeline" width="100%" />
      <br />
      <strong>4. SkinCare v4 &amp; Pregnancy-Safe Regimen</strong>
      <br />
      <sub>6-class probabilities with 63% abstain threshold, zero-retinoid safety filter, and AM/PM timelines</sub>
    </td>
  </tr>
</table>

---

## System Architecture

Every uploaded scan travels through an authenticated, non-blocking pipeline with upfront pixel-bomb defense, optical quality verification, track-specific temperature scaling, and user-isolated persistence:

```mermaid
flowchart LR
    UI["React 18 + Interactive Body-Map"] -->|"Bearer JWT"| AUTH["JWT Revocation & CSPRNG Auth"]
    AUTH -->|"10 MB Cap + Raster Check"| GATE["25MP Pixel-Bomb & EXIF / OpenCV Quality Gate"]
    GATE -->|"run_in_threadpool (≤1024px)"| MODELS["Dual MobileNetV2 + Temperature Scaling"]

    MODELS -->|"Track 1: Oncology (T=1.154, thr=0.454)"| ONC["Grad-CAM Heatmap & Borderline Flag"]
    MODELS -->|"Track 2: SkinCare v4 (T=0.757, abstain=0.63)"| SKIN["6-Class Abstain Gate & Pregnancy Retinoid Filter"]

    ONC --> STORE["WAL SQLite Archive & Scoped Protected Media"]
    SKIN --> STORE
```

---

## Verified Model Performance

All metrics below are computed directly on held-out test sets opened once after temperature scaling and decision thresholds were locked on validation splits (see [`oncology_metrics.json`](backend/ml_models/oncology_metrics.json) and [`skincare_metrics.json`](backend/ml_models/skincare_metrics.json)).

### 1. Track 1 — Oncology Lesion Triage (`skin_classifier.h5`)

- **Dataset Split:** **12,313** images (`8,848` train / `1,721` val / `1,744` test) across **HAM10000** (`10,015`) and **PAD-UFES-20** (`2,298`) via `StratifiedGroupKFold` grouped by `lesion_id` / `patient_id` with inverse-frequency `(source, label)` weighting.
- **Calibration:** Temperature `T = 1.154`, decision threshold `0.454` (`45.4%`), borderline uncertainty band `±0.10`, positive target `High priority (malignant + pre-malignant)`.

| Evaluation Scope | Samples (`n`) | ROC-AUC | Sensitivity (Recall) | Specificity | Precision | Accuracy |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Combined Held-Out Test** | **1,744** | **88.9%** *(95% CI: 86.5% – 90.8%)* | **88.6%** *(95% CI: 84.7% – 91.5%)* | **70.9%** *(95% CI: 68.1% – 73.8%)* | 57.5% | 76.4% |
| **HAM10000** *(Dermoscopy)* | 1,427 | 87.0% | 86.7% | 71.2% | 42.9% | 74.3% |
| **PAD-UFES-20** *(Clinical Smartphone)* | 317 | 88.4% | **90.8%** | 66.7% | **91.2%** | 85.8% |

> **Test Confusion Counts (`n = 1,744`):** `TP = 475`, `FN = 61`, `TN = 857`, `FP = 351` · **Validation AUC (`n = 1,721`):** `90.1%` · **ECE:** `0.133`

### 2. Track 2 — SkinCare & Acne Advisor v4 (`skincare_classifier_v4.keras`)

- **Dataset Split:** **7,807** images (`5,585` train / `1,099` val / `1,123` test) across **ACNE04**, **MSC6**, **SkinIssues**, and **DermNet** (restricted to `other_not_in_scope`), grouped by perceptual hash (`dhash`) via `StratifiedGroupKFold`.
- **Calibration & Safety:** Temperature `T = 0.757`, abstain confidence gate `0.63` (`63.0%`), **Test Accuracy:** `83.0%` *(95% CI: 80.6% – 85.6%)*, **Macro F1:** `82.6%`, **ECE:** `0.030`, **Selective Accuracy (@ ≥63%):** **`88.2%`** at `84.2%` coverage.

| Class (`skincare_config.json`) | Test Support | Precision | Recall | F1-Score |
| :--- | :---: | :---: | :---: | :---: |
| `comedonal_acne` | 282 | 91.9% | 89.0% | **90.5%** |
| `dark_spots_pih` | 179 | 83.8% | 86.6% | **85.2%** |
| `clear_skin` | 91 | 88.1% | 81.3% | **84.6%** |
| `other_not_in_scope` | 176 | 79.9% | 83.5% | **81.7%** |
| `inflammatory_acne` | 197 | 77.4% | 76.6% | **77.0%** |
| `irritation_redness` | 198 | 76.2% | 77.8% | **77.0%** |

---

## Security, Safety & Engineering Highlights

- **JWT Revocation & CSPRNG Auth ([`auth.py`](backend/app/services/auth.py), [`main.py`](backend/app/main.py)):** Uses `bcrypt` (cost 12, auto-migrating legacy SHA-256 hashes on login), HS256 `PyJWT` access tokens (`purpose: "access"`), `token_version` (`tv`) database verification that invalidates active sessions upon password change, and a `secrets.token_urlsafe(48)` CSPRNG fallback when `SKINAI_JWT_SECRET` is unset or under 32 bytes.
- **IDOR Isolation & Scoped Media ([`database.py`](backend/app/services/database.py), [`main.py`](backend/app/main.py)):** All history, dashboard stats, and delete routes enforce `WHERE user_id = ?`. Uploaded scans live in private per-user directories (`backend/uploads/{category}/{user_id}/{uuid}.ext`) served through `/api/v1/media/{category}/{user_id}/{filename}` with either matching user JWT (`403` on cross-user requests), short-lived 30-minute path-scoped media tokens (`purpose: "media"`, `Cache-Control: private, no-store`), `realpath` traversal validation, and automatic disk cleanup on deletion.
- **PDF XSS Sanitizer ([`html.ts`](frontend/src/utils/html.ts), [`ResultsPage.tsx`](frontend/src/pages/ResultsPage.tsx), [`SkinCarePage.tsx`](frontend/src/pages/SkinCarePage.tsx)):** `escapeHtml()` encodes `& < > " '` across all patient tags, filenames, body sites, quality issues, and medication rows before building printable A4 reports, while `safeImageSrc()` allows only validated `data:image/(png|jpeg|webp);base64,...` or safe HTTP/relative URLs.
- **Zero-Leak Pregnancy Safety Filter ([`skincare_pipeline.py`](backend/app/services/skincare_pipeline.py), [`test_backend.py`](backend/test_backend.py)):** Dual backend/frontend `RETINOID_PATTERN` filtering removes every Vitamin A derivative (`Adapalene`, `Differin`, `Marpalene`, `Epiduo`, `Acretin`, `Tretinoin`, `Retinol`, `Isotretinoin`, etc.) from prescriptions, spot treatments, AM/PM routines, and PDF exports when `pregnant_or_nursing` is active — verified across all 16 `skin_type × concern` permutations without clobbering non-retinoids such as `Clindasol`.
- **25MP Pixel-Bomb Guard & Non-Blocking High-Res Inference ([`quality_gate.py`](backend/app/services/quality_gate.py), [`gradcam.py`](backend/app/services/gradcam.py)):** Enforces a 10 MB streaming upload limit, rejects SVG/non-raster uploads, blocks decompression bombs (`MAX_DECODED_PIXELS = 25_000_000`), applies EXIF auto-orientation, caps working images at `1024px` (`<2.0s` end-to-end on `3000×3000` 9MP captures via `run_in_threadpool` without blocking FastAPI event-loop health checks), screens blur/exposure/static-noise via OpenCV, and includes a NaN-free morphological saliency fallback if convolutional gradients vanish.
- **WAL SQLite & Lean Code-Split Frontend ([`database.py`](backend/app/services/database.py), [`App.tsx`](frontend/src/App.tsx), [`vite.config.ts`](frontend/vite.config.ts)):** SQLite runs in `WAL` journal mode with `foreign_keys=ON` and composite `(user_id, id DESC)` indexes; the React 18 frontend uses `React.lazy` route splitting and Vite `manualChunks`, shipping a `64.56 kB` (`19.59 kB` gzipped) main entry bundle.

---

## API Reference

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/` | Public | Service health check and loaded model inventory |
| `GET` | `/api/v1/models/info` | Public | Live calibration parameters and evaluation metrics |
| `POST` | `/api/v1/auth/register` | Public | Create user account (`Patient`, `Clinician`, `Researcher`) and issue JWT |
| `POST` | `/api/v1/auth/login` | Public | Authenticate credentials (`bcrypt`) and issue JWT |
| `PUT` | `/api/v1/auth/profile` | JWT | Update name/email/password and increment `token_version` on password change |
| `POST` | `/api/v1/analyze` | JWT | Oncology triage (`skin_classifier.h5`) + Grad-CAM + OpenCV Quality Gate |
| `GET` | `/api/v1/history` | JWT | Fetch authenticated user's oncology scan archive with scoped media URLs |
| `GET` | `/api/v1/stats` | JWT | Fetch user scan totals and latest-15 risk progression timeline |
| `DELETE` | `/api/v1/history/{record_id}` | JWT | Delete owned oncology record and purge its disk media files |
| `POST` | `/api/v1/skincare/analyze` | JWT | 6-class SkinCare v4 analysis, CIELAB biomarkers, pregnancy filter & AM/PM plan |
| `GET` | `/api/v1/skincare/history` | JWT | Fetch authenticated user's skincare scan archive and prescriptions |
| `DELETE` | `/api/v1/skincare/history/{record_id}` | JWT | Delete owned skincare record and purge its disk media files |
| `GET` | `/api/v1/media/{category}/{user_id}/{filename}` | JWT / Signed | Protected media retrieval (`Bearer` JWT or 30-min path-scoped `?token=`) |

---

## Local Quick Start

### Prerequisites
- **Python 3.10+** (verified on `3.12.10`) & **Node.js 18+**
- Model weights and JSON metadata placed inside `backend/ml_models/` (`skin_classifier.h5`, `oncology_config.json`, `oncology_metrics.json`, `skincare_classifier_v4.keras`, `skincare_config.json`, `skincare_metrics.json`)

### 1. Configure & Run Backend (`FastAPI`)

Create `backend/.env` from [`backend/.env.example`](backend/.env.example) with a strong secret (`>=32` characters) so JWT sessions persist across server restarts:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt

Copy-Item .env.example .env
# Edit backend/.env and set a random >=32-char SKINAI_JWT_SECRET:
# SKINAI_JWT_SECRET="your-strong-32-plus-character-random-secret"
# SKINAI_PUBLIC_URL="http://127.0.0.1:8000"
# SKINAI_CORS_ORIGINS="http://localhost:5173,http://127.0.0.1:5173"

uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Run Backend Test Suite (`pytest`)

```powershell
cd backend
.\venv\Scripts\python.exe -m pytest -v
```

### 3. Run & Build Frontend (`React 18 + Vite`)

```powershell
cd frontend
npm install
npm run dev      # Local dev server at http://localhost:5173
npm run build    # Production TypeScript check + Vite bundle (tsc && vite build)
```

---

## Author

**Youssef Mohamed Morsy** — Computer Science & AI Graduation Project.
