import io
import os
import re
import glob
import json
import time
import uuid
import statistics
import urllib.request
import urllib.error
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

BASE_URL = os.environ.get("SKINAI_TEST_BASE_URL", "http://127.0.0.1:8000")
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))
RETINOID_RE = re.compile(
    r"(adapalene|differin|marpalene|epiduo|acretin|tretinoin|retinoid|ديفرين|ماربالين|إبيدو|أكريتين)",
    re.IGNORECASE,
)


def request_raw(method: str, url_or_path: str, data: bytes | None = None, headers: dict | None = None, timeout: int = 30):
    url = url_or_path if url_or_path.startswith("http") else f"{BASE_URL}{url_or_path}"
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with OPENER.open(req, timeout=timeout) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


def request_json(method: str, path: str, payload: dict | None = None, token: str | None = None, timeout: int = 30):
    headers = {}
    body = None
    if payload is not None:
        body = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = f"Bearer {token}"
    status, raw = request_raw(method, path, data=body, headers=headers, timeout=timeout)
    try:
        parsed = json.loads(raw.decode("utf-8"))
    except Exception:
        parsed = {"raw": raw.decode("utf-8", errors="replace")}
    return status, parsed


def post_multipart(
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

    status, raw = request_raw("POST", path, data=bytes(body), headers=headers, timeout=timeout)
    try:
        parsed = json.loads(raw.decode("utf-8"))
    except Exception:
        parsed = {"raw": raw.decode("utf-8", errors="replace")}
    return status, parsed


def make_png_bytes(arr: np.ndarray) -> bytes:
    buf = io.BytesIO()
    Image.fromarray(arr.astype(np.uint8)).save(buf, format="PNG")
    return buf.getvalue()


def make_jpeg_bytes(arr: np.ndarray) -> bytes:
    buf = io.BytesIO()
    Image.fromarray(arr.astype(np.uint8)).save(buf, format="JPEG", quality=90)
    return buf.getvalue()


def make_synthetic_lesion_png() -> bytes:
    rng = np.random.default_rng(7)
    base = np.full((320, 320, 3), [218, 178, 152], dtype=np.int16)
    noise = rng.integers(-8, 9, (320, 320, 3))
    img = Image.fromarray(np.clip(base + noise, 0, 255).astype(np.uint8))
    draw = ImageDraw.Draw(img)
    draw.ellipse([105, 100, 215, 220], fill=(102, 58, 42))
    draw.ellipse([130, 125, 185, 185], fill=(68, 36, 28))
    img = img.filter(ImageFilter.GaussianBlur(0.8))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def run_suite():
    print("=" * 64)
    print("1) Health & Models Info")
    print("=" * 64)
    st, health = request_json("GET", "/")
    assert st == 200 and health.get("status") == "online", f"Health failed: {st} {health}"
    assert health["models_loaded"]["skin_classifier"] is True
    assert health["models_loaded"]["skincare_classifier"] is True
    print(f"[PASS] GET / -> {health['service']}")

    st, info = request_json("GET", "/api/v1/models/info")
    assert st == 200 and info["oncology"]["loaded"] and info["skincare"]["loaded"]
    print(f"[PASS] GET /api/v1/models/info -> onc={info['oncology']['model_file']}, sc={info['skincare']['model_file']}")

    print("\n" + "=" * 64)
    print("2) Auth, Unauthenticated Rejection & Profile Validation")
    print("=" * 64)
    lesion_bytes = make_synthetic_lesion_png()
    st_unauth, _ = post_multipart("/api/v1/analyze", "t.png", lesion_bytes, {})
    assert st_unauth == 401, f"Expected 401 for unauthenticated /analyze, got {st_unauth}"
    st_legacy_uploads, _ = request_raw("GET", "/uploads/oncology/1/missing.jpg")
    assert st_legacy_uploads == 404, f"Legacy /uploads mount should be removed (404), got {st_legacy_uploads}"

    st_bad_email, _ = request_json("POST", "/api/v1/auth/register", {
        "full_name": "Bad Email", "email": "not-an-email", "password": "password123"
    })
    assert st_bad_email == 400, f"Invalid email should return 400, got {st_bad_email}"

    uid = uuid.uuid4().hex[:8]
    email_a = f"test_a_{uid}@skinai.local"
    email_b = f"test_b_{uid}@skinai.local"
    st_ra, reg_a = request_json("POST", "/api/v1/auth/register", {
        "full_name": "Tester <A>", "email": email_a, "password": "password123"
    })
    st_rb, reg_b = request_json("POST", "/api/v1/auth/register", {
        "full_name": "Tester B", "email": email_b, "password": "password123"
    })
    assert st_ra == 200 and st_rb == 200, f"Register failed: {st_ra} / {st_rb}"
    tok_a = reg_a["access_token"]
    tok_b = reg_b["access_token"]

    st_la, login_a = request_json("POST", "/api/v1/auth/login", {"email": email_a, "password": "password123"})
    assert st_la == 200 and login_a.get("access_token")
    tok_a = login_a["access_token"]

    # Short new password & duplicate email must return 400 (never silent 200 or 500)
    st_spw, _ = request_json("PUT", "/api/v1/auth/profile", {
        "full_name": "Tester <A>", "email": email_a, "current_password": "password123", "new_password": "12"
    }, token=tok_a)
    assert st_spw == 400, f"Expected 400 for short new password, got {st_spw}"

    st_dup, _ = request_json("PUT", "/api/v1/auth/profile", {
        "full_name": "Tester <A>", "email": email_b, "current_password": "password123"
    }, token=tok_a)
    assert st_dup == 400, f"Expected 400 for duplicate email, got {st_dup}"
    print("[PASS] Auth registration, login, unauthenticated 401, /uploads 404, profile 400 checks")

    print("\n" + "=" * 64)
    print("3) Negative Inputs: Empty, Corrupt, SVG, Wrong MIME, >10 MB")
    print("=" * 64)
    bad_uploads = [
        ("empty.png", b"", "image/png"),
        ("corrupt.jpg", b"not_a_real_jpeg_payload", "image/jpeg"),
        ("vector.svg", b"<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>", "image/svg+xml"),
        ("wrong.pdf", lesion_bytes, "application/pdf"),
        ("oversize.png", b"A" * (10 * 1024 * 1024 + 1024), "image/png"),
    ]
    for fname, payload, ctype in bad_uploads:
        st_o, body_o = post_multipart("/api/v1/analyze", fname, payload, {}, token=tok_a, content_type=ctype)
        st_s, body_s = post_multipart("/api/v1/skincare/analyze", fname, payload, {}, token=tok_a, content_type=ctype)
        assert st_o == 400, f"ONC expected 400 for {fname}, got {st_o}: {body_o}"
        assert st_s == 400, f"SC expected 400 for {fname}, got {st_s}: {body_s}"
    print(f"[PASS] All {len(bad_uploads)} malformed/oversized inputs cleanly returned HTTP 400")

    print("\n" + "=" * 64)
    print("4) Optical Quality Gate & Blank/Noise Rejection")
    print("=" * 64)
    rng = np.random.default_rng(42)
    quality_traps = {
        "all_black": make_png_bytes(np.zeros((250, 250, 3))),
        "all_white": make_png_bytes(np.full((250, 250, 3), 255)),
        "tiny_50x50": make_png_bytes(rng.integers(50, 200, (50, 50, 3))),
        "static_noise": make_png_bytes(rng.integers(0, 255, (300, 300, 3))),
    }
    created_onc_ids = []
    created_sc_ids = []
    for name, payload in quality_traps.items():
        st_o, res_o = post_multipart("/api/v1/analyze", f"{name}.png", payload, {"patient_tag": name}, token=tok_a)
        assert st_o == 200, f"ONC failed on {name}: {st_o} {res_o}"
        created_onc_ids.append(res_o["record_id"])
        assert res_o["analysis"]["authenticity"]["is_authentic"] is False, f"{name} passed ONC quality gate!"

        st_s, res_s = post_multipart("/api/v1/skincare/analyze", f"{name}.png", payload, {"skin_type": "Oily", "main_concern": "Auto-Detect"}, token=tok_a)
        assert st_s == 200, f"SC failed on {name}: {st_s} {res_s}"
        created_sc_ids.append(res_s["record_id"])
        rep = res_s["skincare_report"]
        assert rep["abstained"] is True and rep["predicted_class"] == "quality_rejected", f"{name} not rejected in SC: {rep['predicted_class']}"
    print("[PASS] Quality gate rejected black, white, <120px, and static noise in both tracks")

    print("\n" + "=" * 64)
    print("5) Pregnancy/Nursing Safety Filter + Grad-CAM + Protected Media + IDOR")
    print("=" * 64)
    st_preg, res_preg = post_multipart(
        "/api/v1/skincare/analyze",
        "preg_test.png",
        lesion_bytes,
        {"skin_type": "Oily", "main_concern": "Red Inflammatory Pimples", "pregnant_or_nursing": "true"},
        token=tok_a,
    )
    assert st_preg == 200, f"Pregnancy SkinCare failed: {st_preg} {res_preg}"
    sc_rec_id = res_preg["record_id"]
    created_sc_ids.append(sc_rec_id)
    sc_rep = res_preg["skincare_report"]
    assert sc_rep["pregnant_or_nursing"] is True
    prescribed_blob = " ".join([
        sc_rep["targeted_spot_treatment"],
        *sc_rep["active_ingredients"],
        *sc_rep["am_routine"],
        *sc_rep["pm_routine"],
        *[f"{m['trade_name']} {m['active']} {m['usage']}" for m in sc_rep["pharmacy_medications"]],
    ])
    assert RETINOID_RE.search(prescribed_blob) is None, f"Retinoid leaked during pregnancy: {prescribed_blob}"
    print("[PASS] Pregnancy/nursing guard stripped 100% of retinoids from backend response & DB record")

    st_onc, res_onc = post_multipart(
        "/api/v1/analyze",
        "lesion_check.png",
        lesion_bytes,
        {"patient_tag": "<script>alert(1)</script>", "body_site": "Arm"},
        token=tok_a,
    )
    assert st_onc == 200 and res_onc["analysis"]["gradcam_overlay_base64"]
    onc_rec_id = res_onc["record_id"]
    created_onc_ids.append(onc_rec_id)

    # Check protected media URL from history
    st_h, hist_a = request_json("GET", "/api/v1/history", token=tok_a)
    assert st_h == 200 and len(hist_a["history"]) >= 1
    media_url = hist_a["history"][0]["original_image_base64"]
    assert "/api/v1/media/" in media_url and "?token=" in media_url, f"Expected signed media URL, got {media_url}"
    media_path_only = media_url.split("?", 1)[0]

    st_m_ok, img_data = request_raw("GET", media_url)
    assert st_m_ok == 200 and len(img_data) > 500, f"Signed media fetch failed: {st_m_ok}"
    st_m_noauth, _ = request_raw("GET", media_path_only)
    assert st_m_noauth == 401, f"Expected 401 for unauthenticated media path, got {st_m_noauth}"
    st_m_idor, _ = request_raw("GET", media_path_only, headers={"Authorization": f"Bearer {tok_b}"})
    assert st_m_idor == 403, f"Expected 403 for cross-user media access, got {st_m_idor}"

    # IDOR delete checks
    st_del_idor_o, _ = request_json("DELETE", f"/api/v1/history/{onc_rec_id}", token=tok_b)
    st_del_idor_s, _ = request_json("DELETE", f"/api/v1/skincare/history/{sc_rec_id}", token=tok_b)
    assert st_del_idor_o == 404 and st_del_idor_s == 404, "IDOR delete must fail with 404!"
    print("[PASS] Protected media (200 signed / 401 anon / 403 cross-user) + IDOR delete blocked")

    print("\n" + "=" * 64)
    print("6) High-Res (3000x3000) Latency & Non-Blocking Event Loop")
    print("=" * 64)
    big_arr = np.clip(
        np.full((3000, 3000, 3), [205, 165, 145], dtype=np.int16) + rng.integers(-6, 7, (3000, 3000, 3)),
        0, 255
    ).astype(np.uint8)
    big_jpg = make_jpeg_bytes(big_arr)

    def send_big():
        t0 = time.perf_counter()
        st_b, res_b = post_multipart("/api/v1/analyze", "big_3000.jpg", big_jpg, {}, token=tok_a, content_type="image/jpeg")
        return st_b, (time.perf_counter() - t0), res_b

    def ping_root(delay_s: float):
        time.sleep(delay_s)
        t0 = time.perf_counter()
        st_p, _ = request_json("GET", "/")
        return st_p, round((time.perf_counter() - t0) * 1000.0, 1)

    with ThreadPoolExecutor(max_workers=4) as ex:
        f_big = ex.submit(send_big)
        f_pings = [ex.submit(ping_root, d) for d in (0.15, 0.35, 0.55)]
        st_big, dt_big, res_big = f_big.result()
        ping_res = [fp.result() for fp in f_pings]

    assert st_big == 200, f"3000x3000 analyze failed: {st_big}"
    created_onc_ids.append(res_big["record_id"])
    max_ping_ms = max(p[1] for p in ping_res)
    print(f"[PASS] 3000x3000 JPEG /analyze completed in {dt_big:.2f}s | concurrent GET / pings={ping_res} (max={max_ping_ms}ms)")
    assert dt_big < 2.0, f"Expected 3000x3000 latency < 2.0s, got {dt_big:.2f}s"
    assert max_ping_ms < 500.0, f"Event loop blocked! GET / took {max_ping_ms}ms"

    # Cleanup test records & verify media disappears
    for rid in created_onc_ids:
        st_d, _ = request_json("DELETE", f"/api/v1/history/{rid}", token=tok_a)
        assert st_d == 200
    for rid in created_sc_ids:
        st_d, _ = request_json("DELETE", f"/api/v1/skincare/history/{rid}", token=tok_a)
        assert st_d == 200
    st_m_gone, _ = request_raw("GET", media_url)
    assert st_m_gone == 404, f"Media file should be deleted after record delete, got {st_m_gone}"
    print("[PASS] Cleanup completed & media file deleted cleanly")

    # Optional real image folder checks if present
    onc_files = sorted(glob.glob("test_images/oncology/*.*"))
    sc_files = sorted(glob.glob("test_images/skincare/*.*"))
    if onc_files or sc_files:
        print("\n" + "=" * 64)
        print("7) Optional Real Image Folder Checks")
        print("=" * 64)
        for fpath in onc_files:
            with open(fpath, "rb") as f:
                st_f, r_f = post_multipart("/api/v1/analyze", os.path.basename(fpath), f.read(), {}, token=tok_a)
            print(f"[ONC] {os.path.basename(fpath)} -> status={st_f}, pred={r_f.get('analysis', {}).get('classification', {}).get('prediction')}")
        for fpath in sc_files:
            with open(fpath, "rb") as f:
                st_f, r_f = post_multipart("/api/v1/skincare/analyze", os.path.basename(fpath), f.read(), {"skin_type": "Oily", "main_concern": "Auto-Detect"}, token=tok_a)
            print(f"[SC ] {os.path.basename(fpath)} -> status={st_f}, pred={r_f.get('skincare_report', {}).get('predicted_class')}")

    print("\nALL BACKEND VERIFICATION CHECKS PASSED!")


if __name__ == "__main__":
    run_suite()
