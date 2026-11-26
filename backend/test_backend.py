import io
import os
import re
import sys
import json
import time
import uuid
import socket
import sqlite3
import warnings
import threading
import urllib.request
import urllib.error
from concurrent.futures import ThreadPoolExecutor

import jwt
import numpy as np
import pytest
import uvicorn
from PIL import Image, ImageDraw, ImageFilter

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.services import auth as auth_service
from app.services import database as db_service
from app.services import gradcam as gradcam_service
from app.services.quality_gate import evaluate_image_quality_gate
from app.main import app

OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))
RETINOID_RE = re.compile(
    r"(adapalene|differin|marpalene|epiduo|acretin|tretinoin|retinol|retinal|retinaldehyde|isotretinoin|tazarotene|trifarotene|retin-a|retinoid|ديفرين|ماربالين|إبيدو|أكريتين|فيتامين A|فيتامين أ|ريتينويد)",
    re.IGNORECASE,
)


def _find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def request_raw(
    base_url: str,
    method: str,
    url_or_path: str,
    data: bytes | None = None,
    headers: dict | None = None,
    timeout: int = 30,
):
    url = url_or_path if url_or_path.startswith("http") else f"{base_url}{url_or_path}"
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with OPENER.open(req, timeout=timeout) as resp:
            return resp.status, dict(resp.headers.items()), resp.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers.items()), e.read()


def request_json(
    base_url: str,
    method: str,
    path: str,
    payload: dict | None = None,
    token: str | None = None,
    headers: dict | None = None,
    timeout: int = 30,
):
    req_headers = dict(headers or {})
    body = None
    if payload is not None:
        body = json.dumps(payload).encode("utf-8")
        req_headers["Content-Type"] = "application/json"
    if token:
        req_headers["Authorization"] = f"Bearer {token}"
    status, resp_headers, raw = request_raw(base_url, method, path, data=body, headers=req_headers, timeout=timeout)
    try:
        parsed = json.loads(raw.decode("utf-8"))
    except Exception:
        parsed = {"raw": raw.decode("utf-8", errors="replace")}
    return status, resp_headers, parsed


def post_multipart(
    base_url: str,
    path: str,
    filename: str,
    file_bytes: bytes,
    fields: dict,
    token: str | None = None,
    content_type: str = "image/png",
    timeout: int = 60,
):
    boundary = f"----SkinAI{uuid.uuid4().hex}"
    body = bytearray()
    for k, v in fields.items():
        body.extend(f"--{boundary}\r\n".encode())
        body.extend(f'Content-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    body.extend(f"--{boundary}\r\n".encode())
    body.extend(
        f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'
        f"Content-Type: {content_type}\r\n\r\n".encode()
    )
    body.extend(file_bytes)
    body.extend(f"\r\n--{boundary}--\r\n".encode())

    headers = {"Content-Type": f"multipart/form-data; boundary={boundary}"}
    if token:
        headers["Authorization"] = f"Bearer {token}"

    status, resp_headers, raw = request_raw(base_url, "POST", path, data=bytes(body), headers=headers, timeout=timeout)
    try:
        parsed = json.loads(raw.decode("utf-8"))
    except Exception:
        parsed = {"raw": raw.decode("utf-8", errors="replace")}
    return status, resp_headers, parsed


def make_png_bytes(arr: np.ndarray) -> bytes:
    buf = io.BytesIO()
    Image.fromarray(arr.astype(np.uint8)).save(buf, format="PNG")
    return buf.getvalue()


def make_jpeg_bytes(arr: np.ndarray) -> bytes:
    buf = io.BytesIO()
    Image.fromarray(arr.astype(np.uint8)).save(buf, format="JPEG", quality=90)
    return buf.getvalue()


def make_synthetic_lesion_image(blur_radius: float = 0.8) -> Image.Image:
    rng = np.random.default_rng(7)
    base = np.full((320, 320, 3), [218, 178, 152], dtype=np.int16)
    noise = rng.integers(-8, 9, (320, 320, 3))
    img = Image.fromarray(np.clip(base + noise, 0, 255).astype(np.uint8))
    draw = ImageDraw.Draw(img)
    draw.ellipse([105, 100, 215, 220], fill=(102, 58, 42))
    draw.ellipse([130, 125, 185, 185], fill=(68, 36, 28))
    if blur_radius > 0:
        img = img.filter(ImageFilter.GaussianBlur(blur_radius))
    return img


def make_synthetic_lesion_png(blur_radius: float = 0.8) -> bytes:
    buf = io.BytesIO()
    make_synthetic_lesion_image(blur_radius=blur_radius).save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture(scope="session")
def test_env(tmp_path_factory):
    """Spin up an isolated SQLite DB + uploads dir and real uvicorn server for the session."""
    tmp_dir = tmp_path_factory.mktemp("skinai_test_env")
    db_path = str(tmp_dir / "test_skinai.db")
    uploads_dir = str(tmp_dir / "uploads")
    os.makedirs(uploads_dir, exist_ok=True)

    port = _find_free_port()
    base_url = f"http://127.0.0.1:{port}"

    orig_db = db_service.DB_PATH
    orig_uploads = db_service.UPLOADS_DIR
    orig_pub = db_service.PUBLIC_BASE_URL
    import app.main as main_mod
    orig_main_uploads = main_mod.UPLOADS_DIR

    db_service.DB_PATH = db_path
    db_service.UPLOADS_DIR = uploads_dir
    db_service.PUBLIC_BASE_URL = base_url
    main_mod.UPLOADS_DIR = uploads_dir
    db_service.init_db()

    config = uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning")
    server = uvicorn.Server(config)
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()

    deadline = time.time() + 15.0
    while time.time() < deadline:
        try:
            st, _, _ = request_json(base_url, "GET", "/")
            if st == 200:
                break
        except Exception:
            time.sleep(0.1)
    else:
        server.should_exit = True
        raise RuntimeError("Uvicorn test server failed to start in time")

    try:
        yield {"base_url": base_url, "db_path": db_path, "uploads_dir": uploads_dir}
    finally:
        server.should_exit = True
        thread.join(timeout=5)
        db_service.DB_PATH = orig_db
        db_service.UPLOADS_DIR = orig_uploads
        db_service.PUBLIC_BASE_URL = orig_pub
        main_mod.UPLOADS_DIR = orig_main_uploads


@pytest.fixture(scope="session")
def users(test_env):
    base_url = test_env["base_url"]
    uid = uuid.uuid4().hex[:8]
    email_a = f"test_a_{uid}@skinai.local"
    email_b = f"test_b_{uid}@skinai.local"

    st_a, _, reg_a = request_json(
        base_url,
        "POST",
        "/api/v1/auth/register",
        {"full_name": "Tester <A>", "email": email_a, "password": "password123"},
    )
    st_b, _, reg_b = request_json(
        base_url,
        "POST",
        "/api/v1/auth/register",
        {"full_name": "Tester B", "email": email_b, "password": "password123"},
    )
    assert st_a == 200 and st_b == 200
    return {
        "a": {"email": email_a, "password": "password123", "token": reg_a["access_token"], "user": reg_a["user"]},
        "b": {"email": email_b, "password": "password123", "token": reg_b["access_token"], "user": reg_b["user"]},
    }


def test_health_and_models_info(test_env):
    base_url = test_env["base_url"]
    st, _, health = request_json(base_url, "GET", "/")
    assert st == 200 and health.get("status") == "online"
    assert health["models_loaded"]["skin_classifier"] is True
    assert health["models_loaded"]["skincare_classifier"] is True
    assert health["models_loaded"]["image_quality_gate"] is True

    st_info, _, info = request_json(base_url, "GET", "/api/v1/models/info")
    assert st_info == 200
    assert info["oncology"]["loaded"] is True
    assert info["skincare"]["loaded"] is True
    assert len(info["skincare"]["config"]["class_names"]) == 6


def test_database_wal_mode_and_indexes(test_env):
    conn = sqlite3.connect(test_env["db_path"])
    try:
        mode = conn.execute("PRAGMA journal_mode").fetchone()[0]
        assert str(mode).lower() == "wal"
        indexes = {
            row[0]
            for row in conn.execute("SELECT name FROM sqlite_master WHERE type='index'").fetchall()
        }
        assert "idx_analysis_history_user_id" in indexes
        assert "idx_skincare_history_user_id" in indexes
    finally:
        conn.close()


def test_cors_allows_localhost_5173_and_blocks_untrusted_origin(test_env):
    base_url = test_env["base_url"]
    st_ok, h_ok, _ = request_json(
        base_url, "GET", "/", headers={"Origin": "http://localhost:5173"}
    )
    assert st_ok == 200
    assert h_ok.get("access-control-allow-origin") == "http://localhost:5173"

    st_ok2, h_ok2, _ = request_json(
        base_url, "GET", "/", headers={"Origin": "http://127.0.0.1:5173"}
    )
    assert st_ok2 == 200
    assert h_ok2.get("access-control-allow-origin") == "http://127.0.0.1:5173"

    st_bad, h_bad, _ = request_json(
        base_url, "GET", "/", headers={"Origin": "https://evil.example"}
    )
    assert st_bad == 200
    assert "access-control-allow-origin" not in {k.lower(): v for k, v in h_bad.items()}


def test_auth_rejects_unauthenticated_and_non_access_tokens(test_env, users):
    base_url = test_env["base_url"]
    lesion_bytes = make_synthetic_lesion_png()

    for method, path in [
        ("GET", "/api/v1/history"),
        ("GET", "/api/v1/stats"),
        ("GET", "/api/v1/skincare/history"),
    ]:
        st, _, _ = request_json(base_url, method, path)
        assert st == 401, f"Expected 401 for {method} {path}, got {st}"

    st_u1, _, _ = post_multipart(base_url, "/api/v1/analyze", "t.png", lesion_bytes, {})
    st_u2, _, _ = post_multipart(base_url, "/api/v1/skincare/analyze", "t.png", lesion_bytes, {})
    assert st_u1 == 401 and st_u2 == 401

    st_legacy, _, _ = request_raw(base_url, "GET", "/uploads/oncology/1/missing.jpg")
    assert st_legacy == 404

    media_tok = auth_service.create_media_token(users["a"]["user"]["id"], "oncology/1/x.jpg")
    st_mt, _, _ = request_json(base_url, "GET", "/api/v1/history", token=media_tok)
    assert st_mt == 401

    weird_tok = jwt.encode(
        {"sub": str(users["a"]["user"]["id"]), "purpose": "other", "exp": int(time.time()) + 300},
        auth_service.JWT_SECRET,
        algorithm=auth_service.JWT_ALGORITHM,
    )
    st_weird, _, _ = request_json(base_url, "GET", "/api/v1/history", token=weird_tok)
    assert st_weird == 401, f"Non-access token scope must be rejected with 401, got {st_weird}"

    # No predictable static dev JWT secret hardcoded in source
    assert auth_service.JWT_SECRET != "skinai-dev-secret-change-in-production-2026"

    # Valid login & wrong password rejection
    st_login_ok, _, login_ok = request_json(
        base_url, "POST", "/api/v1/auth/login", {"email": users["a"]["email"], "password": users["a"]["password"]}
    )
    assert st_login_ok == 200 and login_ok.get("access_token")
    st_login_bad, _, _ = request_json(
        base_url, "POST", "/api/v1/auth/login", {"email": users["a"]["email"], "password": "wrong-password"}
    )
    assert st_login_bad == 401


def test_register_and_profile_validation_and_idor(test_env, users):
    base_url = test_env["base_url"]

    st_bad_email, _, _ = request_json(
        base_url,
        "POST",
        "/api/v1/auth/register",
        {"full_name": "Bad Email", "email": "not-an-email", "password": "password123"},
    )
    assert st_bad_email == 400

    st_ws_pw, _, _ = request_json(
        base_url,
        "POST",
        "/api/v1/auth/register",
        {"full_name": "Spaces Pass", "email": f"sp_{uuid.uuid4().hex[:6]}@skinai.local", "password": "    "},
    )
    assert st_ws_pw == 400, f"Whitespace-only password must return 400, got {st_ws_pw}"

    st_spw, _, _ = request_json(
        base_url,
        "PUT",
        "/api/v1/auth/profile",
        {
            "full_name": "Tester <A>",
            "email": users["a"]["email"],
            "current_password": users["a"]["password"],
            "new_password": "12",
        },
        token=users["a"]["token"],
    )
    assert st_spw == 400

    st_dup, _, _ = request_json(
        base_url,
        "PUT",
        "/api/v1/auth/profile",
        {
            "full_name": "Tester <A>",
            "email": users["b"]["email"],
            "current_password": users["a"]["password"],
        },
        token=users["a"]["token"],
    )
    assert st_dup == 400

    # IDOR probe: passing user_id of User B inside body while using User A's JWT must never mutate User B
    st_idor_prof, _, upd = request_json(
        base_url,
        "PUT",
        "/api/v1/auth/profile",
        {
            "user_id": users["b"]["user"]["id"],
            "full_name": "Tester <A>",
            "email": users["a"]["email"],
            "current_password": users["a"]["password"],
        },
        token=users["a"]["token"],
    )
    assert st_idor_prof == 200
    assert upd["user"]["id"] == users["a"]["user"]["id"]

    # Arbitrary role mass-assignment & >72-byte bcrypt password limit must be rejected cleanly (not 200 or 500)
    st_role, _, _ = request_json(
        base_url,
        "POST",
        "/api/v1/auth/register",
        {"full_name": "Admin", "email": f"adm_{uuid.uuid4().hex[:6]}@skinai.local", "password": "password123", "role": "SuperAdmin"},
    )
    assert st_role in (400, 422), f"Expected 400/422 for arbitrary role, got {st_role}"

    st_long_pw, _, _ = request_json(
        base_url,
        "POST",
        "/api/v1/auth/register",
        {"full_name": "Long", "email": f"long_{uuid.uuid4().hex[:6]}@skinai.local", "password": "A" * 80},
    )
    assert st_long_pw == 400, f"Expected 400 for >72-byte password, got {st_long_pw}"

    # Password change must revoke previously issued JWTs via token_version
    u_rev_email = f"rev_{uuid.uuid4().hex[:6]}@skinai.local"
    st_rev_reg, _, rev_reg = request_json(
        base_url,
        "POST",
        "/api/v1/auth/register",
        {"full_name": "Revoke Test", "email": u_rev_email, "password": "password123"},
    )
    assert st_rev_reg == 200
    old_tok = rev_reg["access_token"]
    st_pw_chg, _, pw_chg_body = request_json(
        base_url,
        "PUT",
        "/api/v1/auth/profile",
        {
            "full_name": "Revoke Test",
            "email": u_rev_email,
            "current_password": "password123",
            "new_password": "newpassword456",
        },
        token=old_tok,
    )
    assert st_pw_chg == 200 and pw_chg_body.get("access_token")
    st_after_rev, _, _ = request_json(base_url, "GET", "/api/v1/history", token=old_tok)
    assert st_after_rev == 401, f"Old JWT should be revoked after password change, got {st_after_rev}"
    st_new_tok, _, _ = request_json(base_url, "GET", "/api/v1/history", token=pw_chg_body["access_token"])
    assert st_new_tok == 200


def test_negative_uploads_return_400(test_env, users):
    base_url = test_env["base_url"]
    lesion_bytes = make_synthetic_lesion_png()
    # 10000x10000 compressed PNG (~310 KB) pixel-bomb (> 25 MP) must be rejected cleanly with HTTP 400
    pixel_bomb_png = make_png_bytes(np.zeros((10000, 10000, 3), dtype=np.uint8))
    bad_uploads = [
        ("empty.png", b"", "image/png"),
        ("corrupt.jpg", b"not_a_real_jpeg_payload", "image/jpeg"),
        ("vector.svg", b"<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>", "image/svg+xml"),
        ("wrong.pdf", lesion_bytes, "application/pdf"),
        ("oversize.png", b"A" * (10 * 1024 * 1024 + 1024), "image/png"),
        ("pixel_bomb_10k.png", pixel_bomb_png, "image/png"),
    ]
    for fname, payload, ctype in bad_uploads:
        st_o, _, body_o = post_multipart(
            base_url, "/api/v1/analyze", fname, payload, {}, token=users["a"]["token"], content_type=ctype
        )
        st_s, _, body_s = post_multipart(
            base_url, "/api/v1/skincare/analyze", fname, payload, {}, token=users["a"]["token"], content_type=ctype
        )
        assert st_o == 400, f"ONC expected 400 for {fname}, got {st_o}: {body_o}"
        assert st_s == 400, f"SC expected 400 for {fname}, got {st_s}: {body_s}"


def test_optical_quality_gate_rejects_traps_including_blur_and_gradient(test_env, users):
    base_url = test_env["base_url"]
    rng = np.random.default_rng(42)
    grad = np.tile(np.linspace(150, 240, 300, dtype=np.uint8), (300, 1))
    grad_rgb = np.stack([grad, grad, grad], axis=-1)

    traps = {
        "all_black": make_png_bytes(np.zeros((250, 250, 3))),
        "all_white": make_png_bytes(np.full((250, 250, 3), 255)),
        "tiny_50x50": make_png_bytes(rng.integers(50, 200, (50, 50, 3))),
        "static_noise": make_png_bytes(rng.integers(0, 255, (300, 300, 3))),
        "severe_blur": make_synthetic_lesion_png(blur_radius=12.0),
        "smooth_gradient": make_png_bytes(grad_rgb),
    }

    for name, payload in traps.items():
        st_o, _, res_o = post_multipart(
            base_url, "/api/v1/analyze", f"{name}.png", payload, {"patient_tag": name}, token=users["a"]["token"]
        )
        assert st_o == 200, f"ONC failed on {name}: {st_o} {res_o}"
        assert res_o["analysis"]["authenticity"]["is_authentic"] is False, f"{name} passed ONC quality gate!"
        request_json(base_url, "DELETE", f"/api/v1/history/{res_o['record_id']}", token=users["a"]["token"])

        st_s, _, res_s = post_multipart(
            base_url,
            "/api/v1/skincare/analyze",
            f"{name}.png",
            payload,
            {"skin_type": "Oily", "main_concern": "Auto-Detect"},
            token=users["a"]["token"],
        )
        assert st_s == 200, f"SC failed on {name}: {st_s} {res_s}"
        rep = res_s["skincare_report"]
        assert rep["abstained"] is True and rep["predicted_class"] == "quality_rejected", (
            f"{name} was not rejected in SkinCare: {rep['predicted_class']}"
        )
        assert rep["class_probabilities"] == {}, (
            f"Quality-rejected {name} must not leak fake class_probabilities: {rep['class_probabilities']}"
        )
        request_json(base_url, "DELETE", f"/api/v1/skincare/history/{res_s['record_id']}", token=users["a"]["token"])


def test_pregnancy_safety_strips_retinoids_and_preserves_safe_alternatives(test_env, users):
    base_url = test_env["base_url"]
    lesion_bytes = make_synthetic_lesion_png()

    for skin_type in ("Oily", "Combination", "Dry", "Sensitive"):
        for concern in (
            "Whitehead / Pustule",
            "Red Inflammatory Pimples",
            "Dark Spots & Acne Scars (PIH)",
            "Blackheads & Clogged Pores",
        ):
            st_p, _, res_p = post_multipart(
                base_url,
                "/api/v1/skincare/analyze",
                "preg_test.png",
                lesion_bytes,
                {"skin_type": skin_type, "main_concern": concern, "pregnant_or_nursing": "true"},
                token=users["a"]["token"],
            )
            assert st_p == 200
            rep = res_p["skincare_report"]
            assert rep["pregnant_or_nursing"] is True
            prescribed_blob = " ".join(
                [
                    rep["targeted_spot_treatment"],
                    *rep["active_ingredients"],
                    *rep["am_routine"],
                    *rep["pm_routine"],
                    *[f"{m['trade_name']} {m['active']} {m['usage']}" for m in rep["pharmacy_medications"]],
                ]
            )
            assert RETINOID_RE.search(prescribed_blob) is None, f"Retinoid leaked ({skin_type}/{concern}): {prescribed_blob}"
            if concern == "Red Inflammatory Pimples":
                assert "Clindasol" in rep["targeted_spot_treatment"], (
                    f"False-positive retinoid regex clobbered Clindasol in {rep['targeted_spot_treatment']}"
                )
            request_json(base_url, "DELETE", f"/api/v1/skincare/history/{res_p['record_id']}", token=users["a"]["token"])


def test_protected_media_and_idor_isolation(test_env, users):
    base_url = test_env["base_url"]
    lesion_bytes = make_synthetic_lesion_png()

    st_onc, _, res_onc = post_multipart(
        base_url,
        "/api/v1/analyze",
        "lesion_check.png",
        lesion_bytes,
        {"patient_tag": "<script>alert(1)</script>", "body_site": "Arm"},
        token=users["a"]["token"],
    )
    assert st_onc == 200 and res_onc["analysis"]["gradcam_overlay_base64"]
    onc_id = res_onc["record_id"]

    st_h, _, hist_a = request_json(base_url, "GET", "/api/v1/history", token=users["a"]["token"])
    assert st_h == 200 and len(hist_a["history"]) >= 1
    media_url = hist_a["history"][0]["original_image_base64"]
    assert "/api/v1/media/" in media_url and "?token=" in media_url
    media_path = media_url.split("?", 1)[0]

    st_ok, h_ok, img_data = request_raw(base_url, "GET", media_url)
    assert st_ok == 200 and len(img_data) > 500
    cache_ctrl = {k.lower(): v for k, v in h_ok.items()}.get("cache-control", "").lower()
    assert "no-store" in cache_ctrl and "private" in cache_ctrl, f"Expected private, no-store Cache-Control, got {cache_ctrl!r}"

    st_anon, _, _ = request_raw(base_url, "GET", media_path)
    assert st_anon == 401

    st_idor, _, _ = request_raw(base_url, "GET", media_path, headers={"Authorization": f"Bearer {users['b']['token']}"})
    assert st_idor == 403

    # User B cannot delete User A's records or view User A's history
    st_hb, _, hist_b = request_json(base_url, "GET", "/api/v1/history", token=users["b"]["token"])
    assert st_hb == 200 and all(r["id"] != onc_id for r in hist_b["history"])

    st_del_idor, _, _ = request_json(base_url, "DELETE", f"/api/v1/history/{onc_id}", token=users["b"]["token"])
    assert st_del_idor == 404

    st_del_ok, _, _ = request_json(base_url, "DELETE", f"/api/v1/history/{onc_id}", token=users["a"]["token"])
    assert st_del_ok == 200

    st_gone, _, _ = request_raw(base_url, "GET", media_url)
    assert st_gone == 404

    # Authenticated /stats and /skincare/history + skincare IDOR delete & media removal
    st_stats, _, stats_a = request_json(base_url, "GET", "/api/v1/stats", token=users["a"]["token"])
    assert st_stats == 200 and "total_scans" in stats_a["stats"] and "timeline_trend" in stats_a["stats"]

    st_sc, _, res_sc = post_multipart(
        base_url,
        "/api/v1/skincare/analyze",
        "sc_check.png",
        lesion_bytes,
        {"skin_type": "Oily", "main_concern": "Red Inflammatory Pimples", "pregnant_or_nursing": "true"},
        token=users["a"]["token"],
    )
    assert st_sc == 200
    sc_id = res_sc["record_id"]

    st_sh, _, sc_hist_a = request_json(base_url, "GET", "/api/v1/skincare/history", token=users["a"]["token"])
    assert st_sh == 200 and len(sc_hist_a["history"]) >= 1
    latest_sc = next(r for r in sc_hist_a["history"] if r["id"] == sc_id)
    assert latest_sc["skincare_report"]["pregnant_or_nursing"] is True
    sc_media_url = latest_sc["original_image_base64"]
    assert "/api/v1/media/skincare/" in sc_media_url and "?token=" in sc_media_url

    st_sh_b, _, sc_hist_b = request_json(base_url, "GET", "/api/v1/skincare/history", token=users["b"]["token"])
    assert st_sh_b == 200 and all(r["id"] != sc_id for r in sc_hist_b["history"])

    st_sc_del_idor, _, _ = request_json(base_url, "DELETE", f"/api/v1/skincare/history/{sc_id}", token=users["b"]["token"])
    assert st_sc_del_idor == 404

    st_sc_del_ok, _, _ = request_json(base_url, "DELETE", f"/api/v1/skincare/history/{sc_id}", token=users["a"]["token"])
    assert st_sc_del_ok == 200
    st_sc_gone, _, _ = request_raw(base_url, "GET", sc_media_url)
    assert st_sc_gone == 404


def test_gradcam_fallback_never_produces_nan():
    black_bgr = np.zeros((224, 224, 3), dtype=np.uint8)
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        hm = gradcam_service.generate_morphological_fallback_heatmap(black_bgr)
        assert not np.isnan(hm).any() and np.isfinite(hm).all()
        assert float(np.min(hm)) >= 0.0 and float(np.max(hm)) <= 1.0
        runtime_warns = [w for w in caught if issubclass(w.category, RuntimeWarning)]
        assert not runtime_warns, f"Unexpected RuntimeWarnings: {runtime_warns}"

    buf = io.BytesIO()
    make_synthetic_lesion_image().save(buf, format="PNG")
    b64 = gradcam_service.overlay_heatmap_on_image(buf.getvalue(), np.full((7, 7), np.nan, dtype=np.float32))
    assert b64.startswith("data:image/jpeg;base64,")


def test_high_res_3000x3000_resize_latency_and_non_blocking_event_loop(test_env, users):
    base_url = test_env["base_url"]
    rng = np.random.default_rng(42)
    big_arr = np.clip(
        np.full((3000, 3000, 3), [205, 165, 145], dtype=np.int16) + rng.integers(-6, 7, (3000, 3000, 3)),
        0,
        255,
    ).astype(np.uint8)
    big_jpg = make_jpeg_bytes(big_arr)

    def send_big(path: str):
        t0 = time.perf_counter()
        st, _, res = post_multipart(
            base_url, path, "big_3000.jpg", big_jpg, {}, token=users["a"]["token"], content_type="image/jpeg"
        )
        return st, (time.perf_counter() - t0), res

    def ping_root(delay_s: float):
        time.sleep(delay_s)
        t0 = time.perf_counter()
        st, _, _ = request_json(base_url, "GET", "/")
        return st, round((time.perf_counter() - t0) * 1000.0, 1)

    with ThreadPoolExecutor(max_workers=4) as ex:
        f_onc = ex.submit(send_big, "/api/v1/analyze")
        f_pings = [ex.submit(ping_root, d) for d in (0.1, 0.25, 0.4)]
        st_onc, dt_onc, res_onc = f_onc.result()
        pings = [fp.result() for fp in f_pings]

    assert st_onc == 200 and dt_onc < 2.0, f"3000x3000 oncology took {dt_onc:.2f}s"
    assert max(p[1] for p in pings) < 500.0, f"Event loop blocked on /analyze: {pings}"

    # Verify saved/returned image dimensions are capped <= 1024px
    orig_b64 = res_onc["analysis"]["original_image_base64"].split(",", 1)[1]
    import base64
    with Image.open(io.BytesIO(base64.b64decode(orig_b64))) as im_saved:
        assert max(im_saved.size) <= 1024

    request_json(base_url, "DELETE", f"/api/v1/history/{res_onc['record_id']}", token=users["a"]["token"])

    st_sc, dt_sc, res_sc = send_big("/api/v1/skincare/analyze")
    assert st_sc == 200 and dt_sc < 2.0, f"3000x3000 skincare took {dt_sc:.2f}s"
    request_json(base_url, "DELETE", f"/api/v1/skincare/history/{res_sc['record_id']}", token=users["a"]["token"])


if __name__ == "__main__":
    sys.exit(pytest.main([__file__, "-v"]))
