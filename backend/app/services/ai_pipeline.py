import os
import io
import json
import math
import cv2
import numpy as np
from PIL import Image, ImageOps
import tensorflow as tf
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
from app.services.gradcam import (
    generate_gradcam_heatmap,
    overlay_heatmap_on_image,
    encode_original_image_base64,
)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODEL_DIR = os.path.join(BASE_DIR, "ml_models")

ONCOLOGY_CONFIG_PATH = os.path.join(MODEL_DIR, "oncology_config.json")
ONCOLOGY_METRICS_PATH = os.path.join(MODEL_DIR, "oncology_metrics.json")

DEFAULT_ONCOLOGY_CONFIG = {
    "model_file": "skin_classifier.h5",
    "preprocessing": "divide_255",
    "input_size": 224,
    "temperature": 1.0,
    "threshold": 0.45,
    "uncertain_margin": 0.10,
    "positive_label": "High priority (malignant + pre-malignant)",
    "invert_classes": False,
}


def _load_json_safe(path: str, default: dict) -> dict:
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, dict):
                return data
        except Exception as e:
            print(f"⚠️ [AI Pipeline] Could not read {os.path.basename(path)}: {e}")
    return dict(default)


def _apply_temperature_sigmoid(prob: float, temperature: float) -> float:
    """Apply temperature scaling to a binary probability output."""
    t = max(float(temperature or 1.0), 1e-4)
    p = float(np.clip(prob, 1e-7, 1.0 - 1e-7))
    logit = math.log(p / (1.0 - p))
    scaled_logit = logit / t
    return 1.0 / (1.0 + math.exp(-scaled_logit))


class AIPipelineService:
    def __init__(self):
        self.skin_model = None
        self.skin_model_file = None
        self.auth_model = None
        self.config = dict(DEFAULT_ONCOLOGY_CONFIG)
        self.metrics = {}
        self._load_config_and_models()

    def _load_config_and_models(self):
        loaded_cfg = _load_json_safe(ONCOLOGY_CONFIG_PATH, DEFAULT_ONCOLOGY_CONFIG)
        self.config = {**DEFAULT_ONCOLOGY_CONFIG, **loaded_cfg}
        self.metrics = _load_json_safe(ONCOLOGY_METRICS_PATH, {})

        configured_file = self.config.get("model_file", "skin_classifier.h5")
        stem = os.path.splitext(configured_file)[0]
        candidates = [
            configured_file,
            f"{stem}.keras",
            f"{stem}.h5",
            "skin_classifier.keras",
            "skin_classifier.h5",
        ]
        seen = set()
        ordered_candidates = [c for c in candidates if not (c in seen or seen.add(c))]

        for fname in ordered_candidates:
            fpath = os.path.join(MODEL_DIR, fname)
            if os.path.exists(fpath):
                try:
                    self.skin_model = tf.keras.models.load_model(fpath, compile=False)
                    self.skin_model_file = fname
                    print(
                        f"✅ [AI Pipeline] Loaded Oncology Model: {fname} "
                        f"(T={self.config.get('temperature'):.3f}, thr={self.config.get('threshold'):.3f})"
                    )
                    break
                except Exception as e:
                    print(f"⚠️ [AI Pipeline] Could not load {fname}: {e}")

        if self.skin_model is None:
            print("⚠️ [AI Pipeline] No oncology model found in ml_models/.")

    def _decode_oriented_rgb(self, image_bytes: bytes) -> tuple[Image.Image, bytes]:
        """Decode image and apply EXIF orientation so mobile photos are upright."""
        pil_img = Image.open(io.BytesIO(image_bytes))
        pil_img = ImageOps.exif_transpose(pil_img).convert("RGB")
        buf = io.BytesIO()
        pil_img.save(buf, format="PNG")
        return pil_img, buf.getvalue()

    def _evaluate_image_quality(self, pil_img: Image.Image) -> dict:
        """Real Image Quality Gate replacing the deprecated authenticity_detector.h5."""
        rgb = np.array(pil_img, dtype=np.uint8)
        h, w = rgb.shape[:2]
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)

        min_dim = min(h, w)
        lap_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        brightness = float(np.mean(gray))
        contrast = float(np.std(gray))

        issues = []
        penalty = 0.0

        if min_dim < 120:
            issues.append("دقة الصورة منخفضة جدًا (يفضل التصوير عن قرب بدقة أعلى).")
            penalty += 35.0
        elif min_dim < 224:
            issues.append("دقة الصورة متوسطة؛ يفضل تقريب الكاميرا قليلًا.")
            penalty += 10.0

        if lap_var < 25.0:
            issues.append("الصورة مهزوزة أو غير واضحة (Blur).")
            penalty += 35.0
        elif lap_var < 60.0:
            penalty += 10.0

        if brightness < 30.0:
            issues.append("الإضاءة ضعيفة جدًا (صورة مظلمة).")
            penalty += 30.0
        elif brightness > 235.0:
            issues.append("الإضاءة قوية جدًا / فلاش مباشر يطمس التفاصيل.")
            penalty += 25.0

        if contrast < 12.0:
            issues.append("تباين الصورة منخفض جدًا (لا توجد تفاصيل جلدية واضحة).")
            penalty += 30.0

        quality_score = float(np.clip(100.0 - penalty, 10.0, 99.0))
        passed = quality_score >= 55.0

        return {
            "is_authentic": passed,
            "score": round(quality_score, 1),
            "status_label": "QUALITY VERIFIED" if passed else "LOW IMAGE QUALITY",
            "quality_checks": {
                "resolution": f"{w}x{h}",
                "sharpness_laplacian": round(lap_var, 1),
                "brightness_mean": round(brightness, 1),
                "contrast_std": round(contrast, 1),
                "issues": issues,
            },
        }

    def preprocess_image(self, pil_img: Image.Image) -> np.ndarray:
        size = int(self.config.get("input_size", 224))
        image_resized = pil_img.resize((size, size), Image.BILINEAR)
        img_array = np.array(image_resized, dtype=np.float32)
        img_array = np.expand_dims(img_array, axis=0)

        prep = str(self.config.get("preprocessing", "divide_255")).lower()
        if prep in ("divide_255", "rescale_0_1", "0_1"):
            return img_array / 255.0
        return preprocess_input(img_array)

    def analyze_lesion(self, image_bytes: bytes) -> dict:
        pil_img, oriented_bytes = self._decode_oriented_rgb(image_bytes)
        img_tensor = self.preprocess_image(pil_img)
        original_b64 = encode_original_image_base64(oriented_bytes)

        quality_result = self._evaluate_image_quality(pil_img)

        threshold = float(self.config.get("threshold", 0.45))
        temperature = float(self.config.get("temperature", 1.0))
        uncertain_margin = float(self.config.get("uncertain_margin", 0.10))
        invert = bool(self.config.get("invert_classes", False))

        if self.skin_model is not None:
            preds = self.skin_model.predict(img_tensor, verbose=0)
            if preds.shape[-1] == 1:
                raw_prob = float(preds[0][0])
                raw_malignant = (1.0 - raw_prob) if invert else raw_prob
                malignant_prob = _apply_temperature_sigmoid(raw_malignant, temperature)
            else:
                raw_probs = np.clip(preds[0].astype(np.float64), 1e-8, 1.0)
                logits = np.log(raw_probs) / max(temperature, 1e-4)
                logits -= np.max(logits)
                exp_l = np.exp(logits)
                cal_probs = exp_l / np.sum(exp_l)
                malignant_prob = float(cal_probs[0] if invert else cal_probs[1])
                raw_prob = float(raw_probs[0] if invert else raw_probs[1])

            print(
                f"🔍 [Oncology] Raw={raw_prob:.4f} | Calibrated(T={temperature:.2f})={malignant_prob:.4f} | Thr={threshold:.3f}"
            )
        else:
            raise RuntimeError("Oncology model is not loaded. Check backend/ml_models/.")

        is_uncertain = abs(malignant_prob - threshold) < uncertain_margin

        if malignant_prob >= threshold:
            risk_category = "Malignant"
            normalized_conf = 0.5 + ((malignant_prob - threshold) / max(1.0 - threshold, 1e-6)) * 0.49
            confidence = min(99.0, max(52.0, normalized_conf * 100.0))
        else:
            risk_category = "Benign"
            normalized_conf = 0.5 + ((threshold - malignant_prob) / max(threshold, 1e-6)) * 0.49
            confidence = min(99.0, max(52.0, normalized_conf * 100.0))

        if malignant_prob >= 0.70:
            risk_level = "HIGH RISK"
        elif malignant_prob >= threshold:
            risk_level = "MODERATE-HIGH RISK"
        elif is_uncertain:
            risk_level = "BORDERLINE / UNCERTAIN"
        elif malignant_prob >= 0.25:
            risk_level = "LOW-MODERATE RISK"
        else:
            risk_level = "LOW RISK"

        if not quality_result["is_authentic"]:
            clinical_note = (
                "جودة الصورة منخفضة؛ يفضل إعادة التصوير بإضاءة طبيعية واضحة وبدون اهتزاز، ومراجعة طبيب جلدية للتأكد."
            )
        elif risk_category == "Malignant":
            clinical_note = (
                "أولوية عالية للفحص الطبي (يشمل الحالات الخبيثة وما قبل الخبيثة) — يُنصح بزيارة طبيب أمراض جلدية للفحص بالمنظار (Dermoscopy)."
            )
        elif is_uncertain:
            clinical_note = (
                "النتيجة قريبة من الحد الفاصل (Borderline) — يُنصح بمتابعة الآفة الجلدية ومراجعة طبيب جلدية للاطمئنان."
            )
        else:
            clinical_note = (
                "المؤشرات تميل لكونها حميدة، لكن هذه أداة مساعدة تعليمية وليست بديلاً عن التشخيص الطبي عند تغيّر الشكل أو اللون."
            )

        gradcam_base64 = None
        try:
            heatmap = generate_gradcam_heatmap(self.skin_model, img_tensor)
            gradcam_base64 = overlay_heatmap_on_image(oriented_bytes, heatmap)
        except Exception as e:
            print(f"⚠️ [Grad-CAM Warning - Using Saliency Fallback]: {e}")
            gradcam_base64 = overlay_heatmap_on_image(oriented_bytes, None)

        return {
            "authenticity": quality_result,
            "classification": {
                "prediction": risk_category,
                "risk_level": risk_level,
                "confidence_percent": round(confidence, 2),
                "malignant_probability": round(malignant_prob * 100.0, 2),
                "benign_probability": round((1.0 - malignant_prob) * 100.0, 2),
                "is_uncertain": is_uncertain,
                "calibrated_threshold": round(threshold * 100.0, 1),
                "temperature": round(temperature, 3),
                "positive_label": self.config.get("positive_label"),
                "clinical_note": clinical_note,
            },
            "original_image_base64": original_b64,
            "gradcam_overlay_base64": gradcam_base64,
        }


ai_pipeline = AIPipelineService()