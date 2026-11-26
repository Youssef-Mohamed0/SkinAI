import io
import cv2
import numpy as np
from PIL import Image, ImageOps

MAX_DECODED_PIXELS = 25_000_000  # 25 MP cap blocks decompression/pixel bombs before RGB expansion
Image.MAX_IMAGE_PIXELS = MAX_DECODED_PIXELS


def decode_and_normalize_image(
    image_bytes: bytes,
    max_dim: int = 1024,
    max_pixels: int = MAX_DECODED_PIXELS,
) -> tuple[Image.Image, tuple[int, int]]:
    """Decode raw image bytes safely, reject >25 MP pixel bombs, fix EXIF orientation, and cap dimensions."""
    try:
        pil_img = Image.open(io.BytesIO(image_bytes))
        width, height = pil_img.size
        if width <= 0 or height <= 0 or (width * height) > max_pixels:
            raise ValueError(f"Image resolution ({width}x{height}) exceeds the maximum 25 MP limit.")
        pil_img = ImageOps.exif_transpose(pil_img).convert("RGB")
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError("Invalid or corrupted image file.") from exc

    orig_size = pil_img.size
    if max(orig_size) > max_dim:
        pil_img.thumbnail((max_dim, max_dim), Image.BILINEAR)
    return pil_img, orig_size


def evaluate_image_quality_gate(pil_img: Image.Image, orig_size: tuple[int, int] | None = None) -> dict:
    """
    Shared OpenCV optical quality gate for both Oncology and SkinCare tracks.
    Rejects tiny (<120px), blank/uniform, extreme over/under-exposed, severely blurry,
    and synthetic static-noise inputs.
    """
    rgb = np.array(pil_img, dtype=np.uint8)
    h, w = rgb.shape[:2]
    orig_w, orig_h = orig_size if orig_size else (w, h)
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)

    min_dim = min(orig_w, orig_h)
    lap_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    brightness = float(np.mean(gray))
    contrast = float(np.std(gray))

    gray_f = gray.astype(np.float32)
    dx_std = float(np.std(np.diff(gray_f, axis=1))) if w > 1 else 0.0
    dy_std = float(np.std(np.diff(gray_f, axis=0))) if h > 1 else 0.0
    neighbor_diff_ratio = max(dx_std, dy_std) / max(contrast, 1e-5)

    issues = []
    penalty = 0.0
    hard_fail = False

    if min_dim < 120:
        issues.append("دقة الصورة منخفضة جدًا (أقل من 120 بيكسل — يرجى رفع صورة أوضح).")
        penalty += 55.0
        hard_fail = True
    elif min_dim < 224:
        issues.append("دقة الصورة متوسطة؛ يفضل تقريب الكاميرا قليلًا.")
        penalty += 10.0

    if contrast < 12.0:
        issues.append("تباين الصورة منخفض جدًا (صورة سادة أو لا توجد تفاصيل جلدية واضحة).")
        penalty += 50.0
        hard_fail = True
    elif neighbor_diff_ratio > 0.85:
        issues.append("تم رصد تشويش رقمي غير طبيعي (Static Noise) وليس صورة جلدية حقيقية.")
        penalty += 60.0
        hard_fail = True

    if lap_var < 12.0:
        issues.append("الصورة مهزوزة جدًا أو تفتقر للتفاصيل الدقيقة (Blur).")
        penalty += 50.0
        hard_fail = True
    elif lap_var < 25.0:
        issues.append("الصورة مهزوزة أو غير واضحة (Blur).")
        penalty += 35.0
    elif lap_var < 60.0:
        penalty += 10.0

    if brightness < 30.0:
        issues.append("الإضاءة ضعيفة جدًا (صورة مظلمة).")
        penalty += 45.0
        hard_fail = True
    elif brightness > 235.0:
        issues.append("الإضاءة قوية جدًا / فلاش مباشر أو صورة بيضاء تطمس التفاصيل.")
        penalty += 45.0
        hard_fail = True

    quality_score = float(np.clip(100.0 - penalty, 10.0, 99.0))
    passed = (not hard_fail) and (quality_score >= 55.0)

    return {
        "is_authentic": passed,
        "score": round(quality_score, 1),
        "status_label": "QUALITY VERIFIED" if passed else "LOW IMAGE QUALITY",
        "quality_checks": {
            "resolution": f"{orig_w}x{orig_h}",
            "sharpness_laplacian": round(lap_var, 1),
            "brightness_mean": round(brightness, 1),
            "contrast_std": round(contrast, 1),
            "noise_ratio": round(neighbor_diff_ratio, 3),
            "issues": issues,
        },
    }
