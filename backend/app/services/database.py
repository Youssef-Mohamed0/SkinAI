import sqlite3
import os
import json
import uuid
import base64
from datetime import datetime
from typing import Optional
from app.services.auth import hash_password, verify_password

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DB_PATH = os.path.join(BASE_DIR, "skinai_history.db")
UPLOADS_DIR = os.path.join(BASE_DIR, "uploads")
PUBLIC_BASE_URL = os.environ.get("SKINAI_PUBLIC_URL", "http://127.0.0.1:8000")

os.makedirs(UPLOADS_DIR, exist_ok=True)


def _save_base64_to_disk(b64_data: Optional[str], category: str, user_id: int) -> Optional[str]:
    if not b64_data:
        return None
    if b64_data.startswith("/uploads/") or b64_data.startswith("http://") or b64_data.startswith("https://"):
        return b64_data

    try:
        header, encoded = (b64_data.split(",", 1) if "," in b64_data else ("", b64_data))
        ext = "jpg" if "jpeg" in header.lower() or "jpg" in header.lower() else "png"
        raw_bytes = base64.b64decode(encoded)

        target_dir = os.path.join(UPLOADS_DIR, category, str(user_id))
        os.makedirs(target_dir, exist_ok=True)

        fname = f"{uuid.uuid4().hex}.{ext}"
        fpath = os.path.join(target_dir, fname)
        with open(fpath, "wb") as f:
            f.write(raw_bytes)

        return f"/uploads/{category}/{user_id}/{fname}"
    except Exception as e:
        print(f"⚠️ [DB Storage] Could not save image to disk: {e}")
        return b64_data


def _resolve_image_url(val: Optional[str]) -> Optional[str]:
    if not val:
        return val
    if val.startswith("/uploads/"):
        return f"{PUBLIC_BASE_URL.rstrip('/')}{val}"
    return val


def _remove_disk_file(stored_path: Optional[str]):
    if not stored_path or not stored_path.startswith("/uploads/"):
        return
    rel = stored_path.lstrip("/").replace("/", os.sep)
    full_path = os.path.join(BASE_DIR, rel)
    try:
        if os.path.exists(full_path):
            os.remove(full_path)
    except Exception:
        pass


def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_code TEXT UNIQUE NOT NULL,
            full_name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT DEFAULT 'Patient / Client',
            created_at TEXT NOT NULL
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS analysis_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER DEFAULT 1,
            timestamp TEXT NOT NULL,
            filename TEXT NOT NULL,
            patient_tag TEXT DEFAULT 'General Scan',
            body_site TEXT DEFAULT 'Unspecified',
            is_authentic INTEGER NOT NULL,
            auth_score REAL NOT NULL,
            prediction TEXT NOT NULL,
            confidence_percent REAL NOT NULL,
            malignant_probability REAL NOT NULL,
            original_image_base64 TEXT,
            gradcam_overlay_base64 TEXT
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS skincare_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER DEFAULT 1,
            timestamp TEXT NOT NULL,
            filename TEXT NOT NULL,
            skin_type TEXT NOT NULL,
            detected_condition TEXT NOT NULL,
            arabic_title TEXT NOT NULL,
            severity TEXT NOT NULL,
            confidence_percent REAL NOT NULL,
            redness_index REAL NOT NULL,
            pigmentation_index REAL NOT NULL,
            sebum_index REAL NOT NULL,
            report_json TEXT NOT NULL,
            original_image_base64 TEXT,
            annotated_map_base64 TEXT
        )
    """)

    cursor.execute("PRAGMA table_info(analysis_history)")
    columns = [col[1] for col in cursor.fetchall()]
    if "user_id" not in columns:
        cursor.execute("ALTER TABLE analysis_history ADD COLUMN user_id INTEGER DEFAULT 1")

    conn.commit()
    conn.close()


def register_user(full_name: str, email: str, password: str, role: str = "Patient / Client"):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    email_clean = email.strip().lower()
    cursor.execute("SELECT id FROM users WHERE email = ?", (email_clean,))
    if cursor.fetchone():
        conn.close()
        raise ValueError("This email is already registered. Please login instead.")

    created_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    temp_code = f"USR-{int(datetime.now().timestamp())}"

    cursor.execute(
        """
        INSERT INTO users (user_code, full_name, email, password_hash, role, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (temp_code, full_name.strip(), email_clean, hash_password(password), role, created_at),
    )

    user_id = cursor.lastrowid
    user_code = f"USR-{1000 + user_id}"
    cursor.execute("UPDATE users SET user_code = ? WHERE id = ?", (user_code, user_id))
    conn.commit()

    cursor.execute("SELECT id, user_code, full_name, email, role, created_at FROM users WHERE id = ?", (user_id,))
    user_data = dict(cursor.fetchone())
    conn.close()
    return user_data


def authenticate_user(email: str, password: str):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    email_clean = email.strip().lower()
    cursor.execute(
        "SELECT id, user_code, full_name, email, password_hash, role, created_at FROM users WHERE email = ?",
        (email_clean,),
    )
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None

    is_valid, needs_rehash = verify_password(password, row["password_hash"])
    if not is_valid:
        conn.close()
        return None

    if needs_rehash:
        cursor.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (hash_password(password), row["id"]),
        )
        conn.commit()

    user_data = {
        "id": row["id"],
        "user_code": row["user_code"],
        "full_name": row["full_name"],
        "email": row["email"],
        "role": row["role"],
        "created_at": row["created_at"],
    }
    conn.close()
    return user_data


def update_user_profile(
    user_id: int,
    full_name: str,
    email: str,
    current_password: str,
    new_password: Optional[str] = None,
):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute("SELECT password_hash FROM users WHERE id = ?", (user_id,))
    user_row = cursor.fetchone()
    if not user_row:
        conn.close()
        raise ValueError("User account not found.")

    is_valid, _ = verify_password(current_password, user_row["password_hash"])
    if not is_valid:
        conn.close()
        raise PermissionError("Incorrect current password! Identity verification failed.")

    if new_password and len(new_password.strip()) >= 4:
        cursor.execute(
            "UPDATE users SET full_name = ?, email = ?, password_hash = ? WHERE id = ?",
            (full_name.strip(), email.strip().lower(), hash_password(new_password.strip()), user_id),
        )
    else:
        cursor.execute(
            "UPDATE users SET full_name = ?, email = ? WHERE id = ?",
            (full_name.strip(), email.strip().lower(), user_id),
        )
    conn.commit()

    cursor.execute("SELECT id, user_code, full_name, email, role, created_at FROM users WHERE id = ?", (user_id,))
    updated = cursor.fetchone()
    conn.close()
    return dict(updated) if updated else None


def save_analysis_record(
    filename: str,
    results: dict,
    original_b64: Optional[str],
    patient_tag: str = "General Scan",
    body_site: str = "Unspecified",
    user_id: int = 1,
) -> int:
    orig_path = _save_base64_to_disk(original_b64, "oncology", user_id)
    gradcam_path = _save_base64_to_disk(results.get("gradcam_overlay_base64"), "oncology", user_id)

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    cursor.execute(
        """
        INSERT INTO analysis_history (
            user_id, timestamp, filename, patient_tag, body_site,
            is_authentic, auth_score, prediction,
            confidence_percent, malignant_probability,
            original_image_base64, gradcam_overlay_base64
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user_id,
            timestamp,
            filename,
            patient_tag,
            body_site,
            1 if results["authenticity"]["is_authentic"] else 0,
            results["authenticity"]["score"],
            results["classification"]["prediction"],
            results["classification"]["confidence_percent"],
            results["classification"]["malignant_probability"],
            orig_path,
            gradcam_path,
        ),
    )
    record_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return record_id


def get_all_history(user_id: Optional[int] = None, limit: int = 50):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    if user_id is not None:
        cursor.execute("SELECT * FROM analysis_history WHERE user_id = ? ORDER BY id DESC LIMIT ?", (user_id, limit))
    else:
        cursor.execute("SELECT * FROM analysis_history ORDER BY id DESC LIMIT ?", (limit,))
    rows = []
    for row in cursor.fetchall():
        d = dict(row)
        d["original_image_base64"] = _resolve_image_url(d.get("original_image_base64"))
        d["gradcam_overlay_base64"] = _resolve_image_url(d.get("gradcam_overlay_base64"))
        rows.append(d)
    conn.close()
    return rows


def get_dashboard_stats(user_id: Optional[int] = None):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    where_clause = "WHERE user_id = ?" if user_id is not None else ""
    params = (user_id,) if user_id is not None else ()

    cursor.execute(f"SELECT COUNT(*) as total FROM analysis_history {where_clause}", params)
    total = cursor.fetchone()["total"]

    mal_query = f"SELECT COUNT(*) as c FROM analysis_history {where_clause} {'AND' if where_clause else 'WHERE'} prediction = 'Malignant'"
    cursor.execute(mal_query, params)
    malignant_count = cursor.fetchone()["c"]

    ben_query = f"SELECT COUNT(*) as c FROM analysis_history {where_clause} {'AND' if where_clause else 'WHERE'} prediction = 'Benign'"
    cursor.execute(ben_query, params)
    benign_count = cursor.fetchone()["c"]

    syn_query = f"SELECT COUNT(*) as c FROM analysis_history {where_clause} {'AND' if where_clause else 'WHERE'} is_authentic = 0"
    cursor.execute(syn_query, params)
    synthetic_count = cursor.fetchone()["c"]

    cursor.execute(
        f"""
        SELECT * FROM (
            SELECT id, timestamp, malignant_probability, confidence_percent, prediction, body_site
            FROM analysis_history
            {where_clause}
            ORDER BY id DESC LIMIT 15
        ) ORDER BY id ASC
        """,
        params,
    )
    timeline_trend = [dict(row) for row in cursor.fetchall()]

    conn.close()
    return {
        "total_scans": total,
        "malignant_detected": malignant_count,
        "benign_detected": benign_count,
        "synthetic_filtered": synthetic_count,
        "timeline_trend": timeline_trend,
    }


def delete_history_record(record_id: int, user_id: Optional[int] = None) -> bool:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    if user_id is not None:
        cursor.execute(
            "SELECT original_image_base64, gradcam_overlay_base64 FROM analysis_history WHERE id = ? AND user_id = ?",
            (record_id, user_id),
        )
    else:
        cursor.execute(
            "SELECT original_image_base64, gradcam_overlay_base64 FROM analysis_history WHERE id = ?",
            (record_id,),
        )
    row = cursor.fetchone()
    if not row:
        conn.close()
        return False

    if user_id is not None:
        cursor.execute("DELETE FROM analysis_history WHERE id = ? AND user_id = ?", (record_id, user_id))
    else:
        cursor.execute("DELETE FROM analysis_history WHERE id = ?", (record_id,))

    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()

    if deleted:
        _remove_disk_file(row["original_image_base64"])
        _remove_disk_file(row["gradcam_overlay_base64"])
    return deleted


def save_skincare_record(user_id: int, filename: str, report: dict) -> tuple[int, str]:
    orig_path = _save_base64_to_disk(report.get("original_image_base64"), "skincare", user_id)
    annot_path = _save_base64_to_disk(report.get("annotated_map_base64"), "skincare", user_id)

    compact_report = dict(report)
    compact_report["original_image_base64"] = orig_path
    compact_report["annotated_map_base64"] = annot_path

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    biomarkers = report.get("biomarkers", {})
    redness = float(biomarkers.get("erythema_redness_index", 0.0))
    pigment = float(biomarkers.get("pigmentation_pih_index", 0.0))
    sebum = float(biomarkers.get("sebum_oiliness_index", 0.0))

    cursor.execute(
        """
        INSERT INTO skincare_history (
            user_id, timestamp, filename, skin_type,
            detected_condition, arabic_title, severity,
            confidence_percent, redness_index, pigmentation_index,
            sebum_index, report_json, original_image_base64, annotated_map_base64
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user_id,
            timestamp,
            filename,
            report.get("skin_type_analyzed", "Oily"),
            report.get("detected_condition", ""),
            report.get("arabic_title", ""),
            report.get("severity", ""),
            float(report.get("confidence_percent", 90.0)),
            redness,
            pigment,
            sebum,
            json.dumps(compact_report, ensure_ascii=False),
            orig_path,
            annot_path,
        ),
    )
    rec_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return rec_id, timestamp


def get_skincare_history(user_id: Optional[int] = None, limit: int = 30):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    if user_id is not None:
        cursor.execute("SELECT * FROM skincare_history WHERE user_id = ? ORDER BY id DESC LIMIT ?", (user_id, limit))
    else:
        cursor.execute("SELECT * FROM skincare_history ORDER BY id DESC LIMIT ?", (limit,))
    rows = []
    for r in cursor.fetchall():
        d = dict(r)
        d["original_image_base64"] = _resolve_image_url(d.get("original_image_base64"))
        d["annotated_map_base64"] = _resolve_image_url(d.get("annotated_map_base64"))
        try:
            rep = json.loads(d["report_json"])
            if isinstance(rep, dict):
                rep["original_image_base64"] = _resolve_image_url(rep.get("original_image_base64"))
                rep["annotated_map_base64"] = _resolve_image_url(rep.get("annotated_map_base64"))
            d["skincare_report"] = rep
        except Exception:
            d["skincare_report"] = None
        rows.append(d)
    conn.close()
    return rows


def delete_skincare_record(record_id: int, user_id: Optional[int] = None) -> bool:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    if user_id is not None:
        cursor.execute(
            "SELECT original_image_base64, annotated_map_base64 FROM skincare_history WHERE id = ? AND user_id = ?",
            (record_id, user_id),
        )
    else:
        cursor.execute(
            "SELECT original_image_base64, annotated_map_base64 FROM skincare_history WHERE id = ?",
            (record_id,),
        )
    row = cursor.fetchone()
    if not row:
        conn.close()
        return False

    if user_id is not None:
        cursor.execute("DELETE FROM skincare_history WHERE id = ? AND user_id = ?", (record_id, user_id))
    else:
        cursor.execute("DELETE FROM skincare_history WHERE id = ?", (record_id,))

    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()

    if deleted:
        _remove_disk_file(row["original_image_base64"])
        _remove_disk_file(row["annotated_map_base64"])
    return deleted


init_db()