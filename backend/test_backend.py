import io
import os
import json
import glob
import uuid
import urllib.request
import urllib.error
import numpy as np
from PIL import Image

BASE_URL = "http://127.0.0.1:8000"


def get_json(path: str):
    with urllib.request.urlopen(f"{BASE_URL}{path}", timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def post_image(path: str, filename: str, img_bytes: bytes, fields: dict):
    boundary = f"----SkinAI{uuid.uuid4().hex}"
    body = bytearray()
    for k, v in fields.items():
        body.extend(f"--{boundary}\r\n".encode())
        body.extend(f'Content-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    body.extend(f"--{boundary}\r\n".encode())
    body.extend(
        f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'
        f"Content-Type: image/png\r\n\r\n".encode()
    )
    body.extend(img_bytes)
    body.extend(f"\r\n--{boundary}--\r\n".encode())

    req = urllib.request.Request(
        f"{BASE_URL}{path}",
        data=bytes(body),
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def make_png_bytes(arr: np.ndarray) -> bytes:
    buf = io.BytesIO()
    Image.fromarray(arr.astype(np.uint8)).save(buf, format="PNG")
    return buf.getvalue()


print("=" * 60)
print("1) Health Check (GET /)")
print("=" * 60)
health = get_json("/")
print(json.dumps(health, indent=2, ensure_ascii=False))

print("\n" + "=" * 60)
print("2) Models Info (GET /api/v1/models/info)")
print("=" * 60)
info = get_json("/api/v1/models/info")
for key in ("oncology", "skincare"):
    m = info.get(key, {})
    print(f"- {key.upper()}: loaded={m.get('loaded')} | file={m.get('model_file')}")
    print(f"  config: {m.get('config')}")

print("\n" + "=" * 60)
print("3) Automated Quality Gate & Abstain Sanity Checks")
print("=" * 60)
dark_bytes = make_png_bytes(np.zeros((250, 250, 3)))
res_dark = post_image("/api/v1/analyze", "dark_test.png", dark_bytes, {"user_id": "1"})
auth = res_dark["analysis"]["authenticity"]
cls = res_dark["analysis"]["classification"]
print(f"[Oncology Dark Image] Quality={auth['score']} ({auth['status_label']}) | Pred={cls['prediction']} ({cls['malignant_probability']}%)")

res_dark_sc = post_image("/api/v1/skincare/analyze", "dark_test.png", dark_bytes, {"skin_type": "Oily", "main_concern": "Auto-Detect", "user_id": "1"})
sc = res_dark_sc["skincare_report"]
print(f"[SkinCare Dark Image] Pred={sc.get('predicted_class')} | Conf={sc.get('confidence_percent')}% | Abstained={sc.get('abstained')} | OOS={sc.get('out_of_scope')}")

print("\n" + "=" * 60)
print("4) Testing Your Real Images in backend/test_images/")
print("=" * 60)
onc_files = sorted(glob.glob("test_images/oncology/*.*"))
if not onc_files:
    print("No files in test_images/oncology/ (add images to test Oncology).")
for fpath in onc_files:
    with open(fpath, "rb") as f:
        data = f.read()
    r = post_image("/api/v1/analyze", os.path.basename(fpath), data, {"user_id": "1"})
    c = r["analysis"]["classification"]
    q = r["analysis"]["authenticity"]
    has_cam = bool(r["analysis"].get("gradcam_overlay_base64"))
    print(
        f"[ONC] {os.path.basename(fpath):28s} -> {c['prediction']:9s} | "
        f"Malig={c['malignant_probability']:5.1f}% | Risk={c['risk_level']:20s} | "
        f"Quality={q['score']:4.1f} | GradCAM={'OK' if has_cam else 'NO'}"
    )

sc_files = sorted(glob.glob("test_images/skincare/*.*"))
if not sc_files:
    print("No files in test_images/skincare/ (add images to test SkinCare v4).")
for fpath in sc_files:
    with open(fpath, "rb") as f:
        data = f.read()
    r = post_image(
        "/api/v1/skincare/analyze",
        os.path.basename(fpath),
        data,
        {"skin_type": "Oily", "main_concern": "Auto-Detect", "user_id": "1"},
    )
    rep = r["skincare_report"]
    print(
        f"[SC ] {os.path.basename(fpath):28s} -> {str(rep.get('predicted_class')):19s} | "
        f"Conf={rep.get('confidence_percent'):5.1f}% | "
        f"Abstain={str(rep.get('abstained')):5s} | OOS={str(rep.get('out_of_scope')):5s} | "
        f"Title={rep.get('arabic_title')}"
    )