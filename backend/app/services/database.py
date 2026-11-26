import sqlite3
import os
import json
import uuid
import base64
import logging
from datetime import datetime
from typing import Optional
from app.services.auth import hash_password, verify_password, create_media_token

logger = logging.getLogger(__name__)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DB_PATH = os.path.join(BASE_DIR, "skinai_history.db")
UPLOADS_DIR = os.path.join(BASE_DIR, "uploads")
PUBLIC_BASE_URL = os.environ.get("SKINAI_PUBLIC_URL", "http://127.0.0.1:8000")

os.makedirs(UPLOADS_DIR, exist_ok=True)


def _get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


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
        rel = val[len("/uploads/"):].lstrip("/")
        parts = rel.split("/")
        if len(parts) == 3:
            _, uid_str, _ = parts
            try:
                token = create_media_token(int(uid_str), rel)
                return f"{PUBLIC_BASE_URL.rstrip('/')}/api/v1/media/{rel}?token={token}"
            except Exception as exc:
                logger.warning("Failed to sign media URL for %s: %s", rel, exc)
        return f"{PUBLIC_BASE_URL.rstrip('/')}/api/v1/media/{rel}"
    return val


def _remove_disk_file(stored_path: Optional[str]):
    if not stored_path:
        return
    clean_path = stored_path.split("?", 1)[0]
    rel_under_uploads = None
    if clean_path.startswith("/uploads/"):
        rel_under_uploads = clean_path[len("/uploads/"):].lstrip("/")
    elif "/api/v1/media/" in clean_path:
        rel_under_uploads = clean_path.split("/api/v1/media/", 1)[1].lstrip("/")
    if not rel_under_uploads:
        return

    full_path = os.path.realpath(os.path.join(UPLOADS_DIR, rel_under_uploads.replace("/", os.sep)))
    uploads_real = os.path.realpath(UPLOADS_DIR)
    if not full_path.startswith(uploads_real + os.sep):
        return
    try:
        if os.path.exists(full_path):
            os.remove(full_path)
    except OSError as exc:
        logger.warning("Could not remove disk media %s: %s", full_path, exc)


def init_db():
    conn = _get_conn()
    try:
        cursor = conn.cursor()

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_code TEXT UNIQUE NOT NULL,
                full_name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT DEFAULT 'Patient / Client',
                token_version INTEGER DEFAULT 0,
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

        cursor.execute("PRAGMA table_info(users)")
        user_cols = [col[1] for col in cursor.fetchall()]
        if "token_version" not in user_cols:
            cursor.execute("ALTER TABLE users ADD COLUMN token_version INTEGER DEFAULT 0")

        cursor.execute("PRAGMA table_info(analysis_history)")
        columns = [col[1] for col in cursor.fetchall()]
        if "user_id" not in columns:
            cursor.execute("ALTER TABLE analysis_history ADD COLUMN user_id INTEGER DEFAULT 1")

        cursor.execute("CREATE INDEX IF NOT EXISTS idx_analysis_history_user_id ON analysis_history(user_id, id DESC)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_skincare_history_user_id ON skincare_history(user_id, id DESC)")

        conn.commit()
    finally:
        conn.close()


def get_user_token_version(user_id: int) -> Optional[int]:
    """Return the active token_version for a user ID, or None if the user does not exist."""
    conn = _get_conn()
    try:
        row = conn.execute("SELECT COALESCE(token_version, 0) AS tv FROM users WHERE id = ?", (user_id,)).fetchone()
        return int(row["tv"]) if row else None
    finally:
        conn.close()


def register_user(full_name: str, email: str, password: str, role: str = "Patient / Client"):
    conn = _get_conn()
    try:
        cursor = conn.cursor()
        email_clean = email.strip().lower()
        cursor.execute("SELECT id FROM users WHERE email = ?", (email_clean,))
        if cursor.fetchone():
            raise ValueError("This email is already registered. Please login instead.")

        created_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        temp_code = f"USR-TMP-{uuid.uuid4().hex[:12]}"

        try:
            cursor.execute(
                """
                INSERT INTO users (user_code, full_name, email, password_hash, role, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (temp_code, full_name.strip(), email_clean, hash_password(password), role, created_at),
            )
        except sqlite3.IntegrityError:
            raise ValueError("This email is already registered. Please login instead.")

        user_id = cursor.lastrowid
        user_code = f"USR-{1000 + user_id}"
        cursor.execute("UPDATE users SET user_code = ? WHERE id = ?", (user_code, user_id))
        conn.commit()

        cursor.execute("SELECT id, user_code, full_name, email, role, COALESCE(token_version, 0) AS token_version, created_at FROM users WHERE id = ?", (user_id,))
        return dict(cursor.fetchone())
    finally:
        conn.close()


def authenticate_user(email: str, password: str):
    conn = _get_conn()
    try:
        cursor = conn.cursor()
        email_clean = email.strip().lower()
        cursor.execute(
            "SELECT id, user_code, full_name, email, password_hash, role, COALESCE(token_version, 0) AS token_version, created_at FROM users WHERE email = ?",
            (email_clean,),
        )
        row = cursor.fetchone()
        if not row:
            return None

        is_valid, needs_rehash = verify_password(password, row["password_hash"])
        if not is_valid:
            return None

        if needs_rehash:
            cursor.execute(
                "UPDATE users SET password_hash = ? WHERE id = ?",
                (hash_password(password), row["id"]),
            )
            conn.commit()

        return {
            "id": row["id"],
            "user_code": row["user_code"],
            "full_name": row["full_name"],
            "email": row["email"],
            "role": row["role"],
            "token_version": int(row["token_version"]),
            "created_at": row["created_at"],
        }
    finally:
        conn.close()


def update_user_profile(
    user_id: int,
    full_name: str,
    email: str,
    current_password: str,
    new_password: Optional[str] = None,
):
    conn = _get_conn()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT password_hash FROM users WHERE id = ?", (user_id,))
        user_row = cursor.fetchone()
        if not user_row:
            raise LookupError("User account not found.")

        is_valid, _ = verify_password(current_password, user_row["password_hash"])
        if not is_valid:
            raise PermissionError("Incorrect current password! Identity verification failed.")

        clean_name = full_name.strip()
        if not clean_name:
            raise ValueError("Full name cannot be empty.")

        clean_email = email.strip().lower()
        cursor.execute("SELECT id FROM users WHERE email = ? AND id != ?", (clean_email, user_id))
        if cursor.fetchone():
            raise ValueError("This email is already in use by another account.")

        changing_pw = new_password is not None and new_password != ""
        if changing_pw:
            if not new_password.strip() or len(new_password) < 4:
                raise ValueError("New password must be at least 4 non-space characters.")
            if len(new_password.encode("utf-8")) > 72:
                raise ValueError("New password cannot exceed 72 bytes.")

        try:
            if changing_pw:
                cursor.execute(
                    "UPDATE users SET full_name = ?, email = ?, password_hash = ?, token_version = COALESCE(token_version, 0) + 1 WHERE id = ?",
                    (clean_name, clean_email, hash_password(new_password), user_id),
                )
            else:
                cursor.execute(
                    "UPDATE users SET full_name = ?, email = ? WHERE id = ?",
                    (clean_name, clean_email, user_id),
                )
            conn.commit()
        except sqlite3.IntegrityError:
            raise ValueError("This email is already in use by another account.")

        cursor.execute("SELECT id, user_code, full_name, email, role, COALESCE(token_version, 0) AS token_version, created_at FROM users WHERE id = ?", (user_id,))
        updated = cursor.fetchone()
        return dict(updated) if updated else None
    finally:
        conn.close()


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

    conn = _get_conn()
    try:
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
        return record_id
    finally:
        conn.close()


def get_all_history(user_id: Optional[int] = None, limit: int = 50):
    conn = _get_conn()
    try:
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
        return rows
    finally:
        conn.close()


def get_dashboard_stats(user_id: Optional[int] = None):
    conn = _get_conn()
    try:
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

        return {
            "total_scans": total,
            "malignant_detected": malignant_count,
            "benign_detected": benign_count,
            "synthetic_filtered": synthetic_count,
            "timeline_trend": timeline_trend,
        }
    finally:
        conn.close()


def delete_history_record(record_id: int, user_id: Optional[int] = None) -> bool:
    conn = _get_conn()
    try:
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
            return False

        if user_id is not None:
            cursor.execute("DELETE FROM analysis_history WHERE id = ? AND user_id = ?", (record_id, user_id))
        else:
            cursor.execute("DELETE FROM analysis_history WHERE id = ?", (record_id,))

        deleted = cursor.rowcount > 0
        conn.commit()
    finally:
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

    conn = _get_conn()
    try:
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
        return rec_id, timestamp
    finally:
        conn.close()


def get_skincare_history(user_id: Optional[int] = None, limit: int = 30):
    conn = _get_conn()
    try:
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
            except (json.JSONDecodeError, TypeError) as exc:
                logger.warning("Could not parse report_json for skincare record %s: %s", d.get("id"), exc)
                d["skincare_report"] = None
            rows.append(d)
        return rows
    finally:
        conn.close()


def delete_skincare_record(record_id: int, user_id: Optional[int] = None) -> bool:
    conn = _get_conn()
    try:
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
            return False

        if user_id is not None:
            cursor.execute("DELETE FROM skincare_history WHERE id = ? AND user_id = ?", (record_id, user_id))
        else:
            cursor.execute("DELETE FROM skincare_history WHERE id = ?", (record_id,))

        deleted = cursor.rowcount > 0
        conn.commit()
    finally:
        conn.close()

    if deleted:
        _remove_disk_file(row["original_image_base64"])
        _remove_disk_file(row["annotated_map_base64"])
    return deleted


init_db()
