import os
import io
import re
import json
import cv2
import base64
import numpy as np
from PIL import Image
import tensorflow as tf
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
from app.services.quality_gate import decode_and_normalize_image, evaluate_image_quality_gate

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODEL_DIR = os.path.join(BASE_DIR, "ml_models")

SKINCARE_CONFIG_PATH = os.path.join(MODEL_DIR, "skincare_config.json")
SKINCARE_METRICS_PATH = os.path.join(MODEL_DIR, "skincare_metrics.json")

RETINOID_PATTERN = re.compile(
    r"(adapalene|differin|marpalene|epiduo|acretin|tretinoin|retinol|retinal|retinaldehyde|isotretinoin|tazarotene|trifarotene|retin-a|retinoid|ديفرين|ماربالين|إبيدو|أكريتين|فيتامين A|فيتامين أ|ريتينويد)",
    re.IGNORECASE,
)

DEFAULT_CLASS_NAMES = [
    "comedonal_acne",
    "inflammatory_acne",
    "dark_spots_pih",
    "irritation_redness",
    "clear_skin",
    "other_not_in_scope",
]

DEFAULT_SKINCARE_CONFIG = {
    "model_file": "skincare_classifier_v4.keras",
    "class_names": DEFAULT_CLASS_NAMES,
    "preprocessing": "divide_255",
    "input_size": 224,
    "temperature": 1.0,
    "abstain_threshold": 0.63,
    "out_of_scope_class": "other_not_in_scope",
}


def _load_json_safe(path: str, default: dict) -> dict:
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, dict):
                return data
        except Exception as e:
            print(f"⚠️ [SkinCare Pipeline] Could not read {os.path.basename(path)}: {e}")
    return dict(default)


def _softmax_temperature(probs: np.ndarray, temperature: float) -> np.ndarray:
    """Apply temperature scaling to softmax probabilities matching training calibration."""
    t = max(float(temperature or 1.0), 1e-4)
    logits = np.log(np.clip(probs.astype(np.float64), 1e-8, 1.0)) / t
    logits -= np.max(logits)
    exp_l = np.exp(logits)
    return exp_l / np.sum(exp_l)


class SkinCareAdvisorService:
    def __init__(self):
        self.model = None
        self.model_file = None
        self.config = dict(DEFAULT_SKINCARE_CONFIG)
        self.metrics = {}
        self.class_names = list(DEFAULT_CLASS_NAMES)
        self._load_config_and_model()

    def _load_config_and_model(self):
        loaded_cfg = _load_json_safe(SKINCARE_CONFIG_PATH, DEFAULT_SKINCARE_CONFIG)
        self.config = {**DEFAULT_SKINCARE_CONFIG, **loaded_cfg}
        self.metrics = _load_json_safe(SKINCARE_METRICS_PATH, {})
        self.class_names = list(self.config.get("class_names", DEFAULT_CLASS_NAMES))

        configured_file = self.config.get("model_file", "skincare_classifier_v4.keras")
        stem = os.path.splitext(configured_file)[0]
        candidates = [
            f"{stem}.keras",
            f"{stem}.h5",
            configured_file,
            "skincare_classifier_v4.keras",
            "skincare_classifier_v4.h5",
            "skincare_classifier.keras",
            "skincare_classifier.h5",
        ]
        seen = set()
        ordered_candidates = [c for c in candidates if not (c in seen or seen.add(c))]

        for fname in ordered_candidates:
            fpath = os.path.join(MODEL_DIR, fname)
            if os.path.exists(fpath):
                try:
                    self.model = tf.keras.models.load_model(fpath, compile=False)
                    self.model_file = fname
                    print(
                        f"✅ [SkinCare Pipeline] Loaded {fname} | "
                        f"Classes={len(self.class_names)} | "
                        f"T={float(self.config.get('temperature', 1.0)):.3f} | "
                        f"Abstain={float(self.config.get('abstain_threshold', 0.63)):.3f}"
                    )
                    break
                except Exception as e:
                    print(f"⚠️ [SkinCare Pipeline] Could not load {fname}: {e}")

        if self.model is None:
            print("⚠️ [SkinCare Pipeline] No Deep Learning model loaded; falling back to OpenCV heuristics.")
        else:
            size = int(self.config.get("input_size", 224))
            self.model.predict(np.zeros((1, size, size, 3), dtype=np.float32), verbose=0)

    def _preprocess_for_model(self, pil_img: Image.Image) -> np.ndarray:
        size = int(self.config.get("input_size", 224))
        resized = pil_img.resize((size, size), Image.BILINEAR)
        arr = np.expand_dims(np.array(resized, dtype=np.float32), axis=0)
        prep = str(self.config.get("preprocessing", "divide_255")).lower()
        if prep in ("divide_255", "rescale_0_1", "0_1"):
            return arr / 255.0
        return preprocess_input(arr)

    def analyze_skin_condition(
        self,
        image_bytes: bytes,
        skin_type: str = "Oily",
        main_concern: str = "Auto-Detect",
        pregnant_or_nursing: bool = False,
    ) -> dict:
        pil_img, orig_size = decode_and_normalize_image(image_bytes, max_dim=1024)
        quality_result = evaluate_image_quality_gate(pil_img, orig_size=orig_size)

        img_rgb = np.array(pil_img, dtype=np.uint8)
        img_bgr = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2BGR)

        img_resized = cv2.resize(img_bgr, (400, 400))
        img_lab = cv2.cvtColor(img_resized, cv2.COLOR_BGR2Lab)
        img_hsv = cv2.cvtColor(img_resized, cv2.COLOR_BGR2HSV)

        L_chan, A_chan, B_chan = cv2.split(img_lab)
        H_chan, S_chan, V_chan = cv2.split(img_hsv)

        redness_raw = float(np.percentile(A_chan, 88) - np.median(A_chan))
        redness_score = float(np.clip((redness_raw / 22.0) * 100.0, 12.0, 98.0))

        bright_spots = np.sum((L_chan > 215) & (S_chan < 65)) / float(L_chan.size)
        sebum_score = float(np.clip(bright_spots * 950.0 + (25 if skin_type == "Oily" else 10), 15.0, 95.0))

        dark_mask = (L_chan < np.percentile(L_chan, 25)) & (A_chan < np.percentile(A_chan, 70))
        pigmentation_score = float(np.clip((np.sum(dark_mask) / float(L_chan.size)) * 380.0, 10.0, 96.0))

        high_red_zone = cv2.dilate((A_chan > np.percentile(A_chan, 82)).astype(np.uint8), np.ones((15, 15), np.uint8))
        white_core_mask = (L_chan > np.percentile(L_chan, 90)) & (high_red_zone > 0)
        whitehead_ratio = float(np.sum(white_core_mask) / float(L_chan.size))

        gray = cv2.cvtColor(img_resized, cv2.COLOR_BGR2GRAY)
        laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        texture_score = float(np.clip((laplacian_var / 650.0) * 100.0, 18.0, 94.0))

        model_confidence = None
        condition_key = "inflammatory_acne"
        predicted_class = None
        abstained = False
        out_of_scope = False
        class_probabilities = {}

        abstain_threshold = float(self.config.get("abstain_threshold", 0.63))
        temperature = float(self.config.get("temperature", 1.0))
        oos_class = str(self.config.get("out_of_scope_class", "other_not_in_scope"))

        # Reject blank / pure white / pure black / static-noise / severe-blur / <120px inputs before running CNN
        if not quality_result["is_authentic"]:
            abstained = True
            condition_key = "uncertain_abstain"
            predicted_class = "quality_rejected"
            model_confidence = 0.0
        else:
            if self.model is not None:
                tensor_in = self._preprocess_for_model(pil_img)
                raw_preds = self.model.predict(tensor_in, verbose=0)[0]
                cal_probs = _softmax_temperature(raw_preds, temperature)
                n_out = min(len(cal_probs), len(self.class_names))
                class_probabilities = {
                    self.class_names[i]: round(float(cal_probs[i] * 100.0), 1)
                    for i in range(n_out)
                }
                pred_idx = int(np.argmax(cal_probs[:n_out]))
                top_prob = float(cal_probs[pred_idx])
                model_confidence = top_prob * 100.0
                model_pred_class = self.class_names[pred_idx]
            else:
                top_prob = 0.0
                model_pred_class = None

            if main_concern != "Auto-Detect":
                concern_map = {
                    "Whitehead / Pustule": "whitehead_pustule",
                    "Red Inflammatory Pimples": "inflammatory_acne",
                    "Dark Spots & Acne Scars (PIH)": "dark_spots_pih",
                    "Blackheads & Clogged Pores": "comedonal_acne",
                    "Redness / Eczema / Irritation": "irritation_redness",
                    "Clear / Normal Skin": "clear_skin",
                }
                condition_key = concern_map.get(main_concern, "inflammatory_acne")
                predicted_class = condition_key
                if class_probabilities:
                    mapped_model_key = "inflammatory_acne" if condition_key == "whitehead_pustule" else condition_key
                    model_confidence = float(class_probabilities.get(mapped_model_key, model_confidence or 0.0))
            elif self.model is not None and model_pred_class is not None:
                predicted_class = model_pred_class
                print(
                    f"🔍 [SkinCare v4] Pred={predicted_class} | Conf={model_confidence:.1f}% | "
                    f"AbstainThr={abstain_threshold * 100:.1f}%"
                )

                if predicted_class == oos_class:
                    out_of_scope = True
                    condition_key = "other_not_in_scope"
                elif top_prob < abstain_threshold:
                    abstained = True
                    condition_key = "uncertain_abstain"
                else:
                    condition_key = predicted_class
                    if condition_key == "inflammatory_acne" and whitehead_ratio > 0.012:
                        condition_key = "whitehead_pustule"
            else:
                if redness_score >= 52 and whitehead_ratio > 0.012:
                    condition_key = "whitehead_pustule"
                elif redness_score >= 55:
                    condition_key = "inflammatory_acne"
                elif pigmentation_score >= 58 and redness_score < 48:
                    condition_key = "dark_spots_pih"
                elif texture_score >= 65 and skin_type in ["Dry", "Sensitive"]:
                    condition_key = "irritation_redness"
                else:
                    condition_key = "comedonal_acne"
                predicted_class = condition_key
                model_confidence = float(np.clip(60.0 + (redness_score * 0.2), 60.0, 82.0))

        annotated_b64 = self._create_annotated_skin_map(img_resized, A_chan, L_chan, condition_key)
        original_b64 = self._encode_bgr(img_resized)
        prescription = self._build_clinical_prescription(
            condition_key=condition_key,
            skin_type=skin_type,
            pregnant_or_nursing=pregnant_or_nursing,
        )

        if not quality_result["is_authentic"] and quality_result["quality_checks"]["issues"]:
            issues_txt = " — ".join(quality_result["quality_checks"]["issues"])
            prescription["explanation"] = f"تم رفض الصورة بواسطة بوابة جودة الصورة: {issues_txt}"

        final_conf = model_confidence if model_confidence is not None else 0.0

        return {
            "detected_condition": prescription["title"],
            "arabic_title": prescription["arabic_title"],
            "severity": prescription["severity"],
            "confidence_percent": round(float(final_conf), 1),
            "skin_type_analyzed": skin_type,
            "pregnant_or_nursing": bool(pregnant_or_nursing),
            "predicted_class": predicted_class,
            "abstained": abstained,
            "out_of_scope": out_of_scope,
            "abstain_threshold_percent": round(abstain_threshold * 100.0, 1),
            "class_probabilities": class_probabilities,
            "model_file": self.model_file,
            "quality_checks": quality_result,
            "biomarkers": {
                "erythema_redness_index": round(redness_score, 1),
                "pigmentation_pih_index": round(pigmentation_score, 1),
                "sebum_oiliness_index": round(sebum_score, 1),
                "texture_roughness_index": round(texture_score, 1),
            },
            "clinical_explanation": prescription["explanation"],
            "active_ingredients": prescription["active_ingredients"],
            "pharmacy_medications": prescription["pharmacy_medications"],
            "targeted_spot_treatment": prescription["spot_treatment"],
            "am_routine": prescription["am_routine"],
            "pm_routine": prescription["pm_routine"],
            "avoid_list": prescription["avoid_list"],
            "original_image_base64": original_b64,
            "annotated_map_base64": annotated_b64,
        }

    def _create_annotated_skin_map(self, img_bgr, A_chan, L_chan, condition_key):
        if condition_key in ("clear_skin", "other_not_in_scope", "uncertain_abstain"):
            return self._encode_bgr(img_bgr)

        overlay = img_bgr.copy()
        if condition_key in ("inflammatory_acne", "whitehead_pustule", "irritation_redness", "eczema_irritation"):
            thresh_val = np.percentile(A_chan, 86)
            mask = (A_chan >= thresh_val).astype(np.uint8) * 255
            box_color = (68, 68, 239)
        else:
            thresh_val = np.percentile(L_chan, 22)
            mask = (L_chan <= thresh_val).astype(np.uint8) * 255
            box_color = (14, 165, 233)

        kernel = np.ones((7, 7), np.uint8)
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)

        heatmap_color = cv2.applyColorMap(cv2.GaussianBlur(mask, (25, 25), 0), cv2.COLORMAP_TURBO)
        blended = cv2.addWeighted(overlay, 0.72, heatmap_color, 0.28, 0)

        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        contours = sorted(contours, key=cv2.contourArea, reverse=True)[:6]

        for cnt in contours:
            if cv2.contourArea(cnt) > 60:
                (x, y), radius = cv2.minEnclosingCircle(cnt)
                center = (int(x), int(y))
                radius = max(14, min(int(radius * 1.3), 75))
                cv2.circle(blended, center, radius, box_color, 2, cv2.LINE_AA)
                cv2.circle(blended, center, 2, (0, 255, 255), -1)

        return self._encode_bgr(blended)

    def _encode_bgr(self, img_bgr):
        ok, buffer = cv2.imencode(".jpg", img_bgr, [int(cv2.IMWRITE_JPEG_QUALITY), 88])
        if not ok:
            raise ValueError("Failed to encode skincare image.")
        return f"data:image/jpeg;base64,{base64.b64encode(buffer).decode('utf-8')}"

    def _build_clinical_prescription(
        self,
        condition_key: str,
        skin_type: str,
        pregnant_or_nursing: bool = False,
    ) -> dict:
        is_gentle = skin_type in ["Dry", "Sensitive"]
        use_pregnancy_safe = bool(pregnant_or_nursing)
        use_safe_non_retinoid = is_gentle or use_pregnancy_safe

        irritation_entry = {
            "title": "Barrier Impairment / Redness, Rosacea & Eczema",
            "arabic_title": "التهاب حاجز البشرة / احمرار أو وردية أو إكزيما",
            "severity": "Sensitive Barrier Alert",
            "explanation": "ضعف في حاجز البشرة الواقي مع احمرار أو تهيّج. يجب إيقاف جميع المقشرات والأحماض فوراً والتركيز على المراهم المرممة للحاجز الجلدي.",
            "spot_treatment": "كريم مرمم مكثف يحتوي على Panthenol 5% + Madecassoside + Zinc (مثل La Roche-Posay Cicaplast Baume B5 أو Panthenol) مرتين إلى 3 مرات يومياً.",
            "active_ingredients": [
                "Panthenol (Vitamin B5) 5%",
                "Ceramides NP/AP/EOP",
                "Madecassoside (Cica)",
                "Colloidal Oatmeal",
            ],
            "pharmacy_medications": [
                {
                    "trade_name": "La Roche-Posay Cicaplast Baume B5+ / Bioderma Cicabio",
                    "active": "Panthenol 5% + Madecassoside + Zinc",
                    "usage": "يدهن مرتين إلى 3 مرات يومياً لترميم حاجز البشرة وإزالة الاحمرار",
                },
                {
                    "trade_name": "CeraVe Moisturizing Cream / Macro Panthenol",
                    "active": "3 Essential Ceramides + Hyaluronic Acid",
                    "usage": "مرطب مكثف على بشرة منداة بعد الغسيل",
                },
                {
                    "trade_name": "Avène Thermal Spring Water / Cetaphil Gentle Wash",
                    "active": "Soothing Soap-Free Formula",
                    "usage": "تنظيف وتهدئة البشرة بدون أي فرك أو صابون",
                },
            ],
        }

        catalog = {
            "whitehead_pustule": {
                "title": "Inflammatory Pustule / Whitehead Acne",
                "arabic_title": "حباية ملتهبة برأس أبيض (Pustule / Whitehead)",
                "severity": "Moderate Inflammatory",
                "explanation": "المسام مسدودة بـ Sebum وبكتيريا C. acnes مما تسبب في تكوين بؤرة بيضاء محاطة بهالة التهابية حمراء. يمنع عصرها باليد تماماً لتجنب ترك ندبة أو حفرة دائمة.",
                "spot_treatment": (
                    "كريم Skinoren (Azelaic Acid 20%) أو جل Clindasol 1% الموضعي على رأس الحباية مرتين يومياً + لاصقات الحبوب (Hydrocolloid Acne Patches)."
                    if use_safe_non_retinoid
                    else "جل Differin 0.1% (أو Marpalene) أو جل Acnex / Benzoyl Peroxide 2.5% يوضع كنقطة صغيرة على الحباية فقط ليلاً لتجفيفها وقتل البكتيريا."
                ),
                "active_ingredients": (
                    ["Azelaic Acid 15-20%", "Clindamycin 1%", "Niacinamide 5%", "Hydrocolloid Patches"]
                    if use_safe_non_retinoid
                    else ["Adapalene 0.1% (Vitamin A)", "Benzoyl Peroxide 2.5%", "Salicylic Acid 2%", "Niacinamide 5%"]
                ),
                "pharmacy_medications": (
                    [
                        {"trade_name": "Skinoren Cream / Azaderm (سكينورين أو أزاديرم)", "active": "Azelaic Acid 20%", "usage": "نقطة على الحباية مرتين يومياً (آمن للحمل والرضاعة والبشرة الحساسة)"},
                        {"trade_name": "Clindasol Gel / Dalacin-T (كلينداسول جل)", "active": "Clindamycin 1%", "usage": "دهان موضعي على الرأس الأبيض صباحاً ومساءً"},
                        {"trade_name": "La Roche-Posay Cicaplast Baume B5", "active": "Panthenol 5% + Madecassoside", "usage": "مرطب مرمم حول الحباية لمنع التقشير والاحمرار"},
                    ]
                    if use_safe_non_retinoid
                    else [
                        {"trade_name": "Differin 0.1% Gel / Marpalene (ديفرين أو ماربالين جل)", "active": "Adapalene 0.1% (Retinoid)", "usage": "مسحة خفيفة على الحبوب ليلاً فقط في الظلام"},
                        {"trade_name": "Epiduo Gel / Acnex (إبيدو جل)", "active": "Adapalene + Benzoyl Peroxide", "usage": "نقطة موضعية على الحباية الملتهبة ليلاً لتجفيفها سريعاً"},
                        {"trade_name": "Effaclar Duo(+)M / Starville Acne Gel", "active": "Salicylic Acid + Niacinamide", "usage": "دهان يومي لتنظيم الدهون ومنع أثر الحباية"},
                    ]
                ),
            },
            "inflammatory_acne": {
                "title": "Inflammatory Papular Acne",
                "arabic_title": "حبوب حمراء ملتهبة تحت السطح (Papular Acne)",
                "severity": "Moderate-High Erythema",
                "explanation": "التهاب نشط داخل جدار المسام يظهر على شكل حبوب حمراء مؤلمة. يحتاج لمضادات التهاب موضعية آمنة وتنظيم لإفرازات المسام.",
                "spot_treatment": (
                    "كريم Skinoren / Azaderm (Azelaic Acid 20%) + جل Clindasol 1% لتهدئة الالتهاب بأمان تام أثناء الحمل والرضاعة والبشرة الحساسة."
                    if use_safe_non_retinoid
                    else "جل Epiduo (Adapalene 0.1% + Benzoyl Peroxide 2.5%) أو Differin Gel نقطة خفيفة على الحبوب الملتهبة ليلاً."
                ),
                "active_ingredients": (
                    ["Azelaic Acid 15-20%", "Clindamycin 1%", "Niacinamide 5%", "Panthenol (Vitamin B5)"]
                    if use_safe_non_retinoid
                    else ["Adapalene 0.1% (Retinoid)", "Benzoyl Peroxide 2.5%", "Salicylic Acid 2%", "Zinc PCA"]
                ),
                "pharmacy_medications": (
                    [
                        {"trade_name": "Azaderm / Skinoren Cream (أزاديرم أو سكينورين)", "active": "Azelaic Acid 20%", "usage": "دهان على الحبوب الحمراء مساءً لتهدئة الالتهاب بأمان"},
                        {"trade_name": "Clindasol Solution / Gel (كلينداسول)", "active": "Clindamycin 1% Antibiotic", "usage": "نقطة على الحباية الملتهبة مرتين يومياً لمدة 7 أيام"},
                        {"trade_name": "Topigent / Shan Soothing Gel", "active": "Panthenol + Ceramides", "usage": "مرطب طبي خفيف صباحاً ومساءً"},
                    ]
                    if use_safe_non_retinoid
                    else [
                        {"trade_name": "Epiduo Gel (إبيدو جل)", "active": "Adapalene 0.1% + Benzoyl Peroxide 2.5%", "usage": "نقطة صغيرة على الحبوب الحمراء ليلاً (3-4 مرات أسبوعياً)"},
                        {"trade_name": "Differin Gel / Acretin 0.025% (ديفرين أو أكريتين)", "active": "Retinoid (Vitamin A Derivative)", "usage": "مسحة بحجم حبة البازلاء ليلاً بعد الغسول بـ 20 دقيقة"},
                        {"trade_name": "La Roche-Posay Effaclar Purifying Gel", "active": "Zinc PCA + Salicylic Wash", "usage": "غسول طبي مرتين يومياً لتقليل دهون البشرة"},
                    ]
                ),
            },
            "dark_spots_pih": {
                "title": "Post-Inflammatory Hyperpigmentation (PIH)",
                "arabic_title": "آثار حبوب بنية وتصبغات ما بعد الالتهاب (PIH)",
                "severity": "Pigmentary Sequelae",
                "explanation": "بقع بنية أو داكنة مسطحة ناتجة عن إفراز الميلانين الزائد بعد شفاء حبوب سابقة. العلاج يعتمد على مثبطات الميلانين والتجديد الآمن مع حماية صارمة من الشمس.",
                "spot_treatment": (
                    "سيروم Niacinamide 5% مع كريم Skinoren (Azelaic Acid 20%) ليلاً لتفتيح الآثار البنية بأمان تام."
                    if use_safe_non_retinoid
                    else "سيروم Niacinamide 10% + Alpha Arbutin صباحاً، مع استخدام جل Differin 0.1% أو Acretin 0.025% ليلاً لتسريع تبديل طبقات الجلد المتصبغة."
                ),
                "active_ingredients": (
                    ["Azelaic Acid 15-20%", "Niacinamide 5%", "Vitamin C (Ascorbic Acid)", "Licorice Root Extract"]
                    if use_safe_non_retinoid
                    else ["Adapalene 0.1% / Tretinoin", "Niacinamide 10%", "Alpha Arbutin 2%", "Tranexamic Acid 3%"]
                ),
                "pharmacy_medications": (
                    [
                        {"trade_name": "Skinoren / Azaderm Cream (سكينورين كريم)", "active": "Azelaic Acid 20%", "usage": "يدهن على البقع البنية ليلاً لتفتيح التصبغات بأمان"},
                        {"trade_name": "La Roche-Posay Mela B3 / Niacinamide Serum", "active": "Niacinamide + Melasyl / Vitamin C", "usage": "سيروم مفتح للآثار البنية صباحاً ومساءً"},
                        {"trade_name": "La Roche-Posay Anthelios Invisible SPF 50+", "active": "Broad-Spectrum UV Filters", "usage": "واقي شمس أساسي صباحاً لمنع غمقان الآثار"},
                    ]
                    if use_safe_non_retinoid
                    else [
                        {"trade_name": "Differin 0.1% / Acretin 0.025% (ديفرين أو أكريتين)", "active": "Retinoid Cell-Turnover", "usage": "ليلاً لتقشير الطبقة المتصبغة وتجديد الجلد"},
                        {"trade_name": "Mela-Off / Isis Pharma Neotone / Starville Whitening", "active": "Alpha Arbutin + Niacinamide + Licorice", "usage": "دهان موضعي على الآثار البنية لتثبيط الميلانين"},
                        {"trade_name": "Eucerin Oil-Control SPF 50+ / Anthelios Dry-Touch", "active": "Mattifying Sunblock SPF 50+", "usage": "واقي شمس جاف الملمس صباحاً قبل الخروج بـ 15 دقيقة"},
                    ]
                ),
            },
            "comedonal_acne": {
                "title": "Closed & Open Comedones (Blackheads / Texture)",
                "arabic_title": "رؤوس سوداء وحبوب تحت الجلد ومسام مسدودة",
                "severity": "Mild-Moderate Comedonal",
                "explanation": "تراكم الدهون المؤكسدة والخلايا الميتة داخل المسام (رؤوس سوداء أو حبوب صغيرة بلون الجلد). يتم التعامل معها بمقشرات لطيفة ومنظمات دهون متوافقة مع حالة البشرة.",
                "spot_treatment": (
                    "كريم Skinoren (Azelaic Acid 20%) مع مقشر لطيف بـ Mandelic Acid 10% أو Lactic Acid 5% مرتين أسبوعياً ليلاً لتنظيف المسام بأمان تام."
                    if use_pregnancy_safe
                    else (
                        "مقشر لطيف بـ Mandelic Acid 10% أو Lactic Acid 5% مرتين أسبوعياً ليلاً لتنظيف المسام دون جفاف."
                        if is_gentle
                        else "سيروم Salicylic Acid (BHA) 2% لتسليك المسام الدهنية + جل Differin 0.1% (Adapalene) ليلاً لمنع تكون الرؤوس السوداء."
                    )
                ),
                "active_ingredients": (
                    ["Azelaic Acid 20%", "Niacinamide 5%", "Mandelic Acid 10%", "Panthenol (Vitamin B5)"]
                    if use_pregnancy_safe
                    else (
                        ["Mandelic Acid 10%", "PHA (Gluconolactone)", "Niacinamide 5%", "Squalane"]
                        if is_gentle
                        else ["Salicylic Acid (BHA) 2%", "Adapalene 0.1% (Vitamin A)", "Niacinamide 10%", "Kaolin Clay"]
                    )
                ),
                "pharmacy_medications": (
                    [
                        {"trade_name": "Skinoren / Azaderm Cream (سكينورين أو أزاديرم)", "active": "Azelaic Acid 20%", "usage": "يدهن على مناطق الرؤوس السوداء مساءً (بديل آمن أثناء الحمل والرضاعة)"},
                        {"trade_name": "CeraVe Hydrating Cleanser / Cetaphil", "active": "Ceramides + Niacinamide", "usage": "غسول طبي غير مسبب لانسداد المسام"},
                        {"trade_name": "Shan Gel / Cicaplast Baume B5", "active": "Panthenol + Hyaluronic Acid", "usage": "مرطب يومي خفيف لدعم حاجز البشرة"},
                    ]
                    if use_pregnancy_safe
                    else (
                        [
                            {"trade_name": "Marpalene / Differin 0.1% Cream (كريم ديفرين أو ماربالين)", "active": "Adapalene 0.1% Cream", "usage": "مرتين أسبوعياً ليلاً فوق طبقة مرطب (طريقة الساندوتش)"},
                            {"trade_name": "CeraVe Hydrating Cleanser / Cetaphil", "active": "Ceramides + Hyaluronic Acid", "usage": "غسول طبي غير مسبب لانسداد المسام"},
                            {"trade_name": "Shan Gel / Malinda Cream", "active": "Panthenol + Vitamin E", "usage": "مرطب يومي خفيف"},
                        ]
                        if is_gentle
                        else [
                            {"trade_name": "Differin 0.1% Gel / Acretin 0.025% (ديفرين أو أكريتين)", "active": "Retinoid (Vitamin A Derivative)", "usage": "العلاج الذهبي للحبوب تحت الجلد والرؤوس السوداء ليلاً"},
                            {"trade_name": "La Roche-Posay Effaclar Serum / Paula's Choice BHA", "active": "Salicylic Acid 2% (BHA)", "usage": "يذيب الدهون المتأكسدة داخل المسام (3 مرات أسبوعياً بالتبادل)"},
                            {"trade_name": "CeraVe SA Smoothing Cleanser / Starville Acne Wash", "active": "Salicylic Acid + Ceramides", "usage": "غسول يومي يُترك دقيقة على الأنف والجبهة قبل الشطف"},
                        ]
                    )
                ),
            },
            "irritation_redness": irritation_entry,
            "eczema_irritation": irritation_entry,
            "clear_skin": {
                "title": "Clear / Healthy Skin",
                "arabic_title": "بشرة صافية وصحية (لا توجد مشاكل حبوب واضحة)",
                "severity": "Healthy / Maintenance",
                "explanation": "البشرة تبدو صافية ومتوازنة بدون علامات واضحة لحبوب نشطة أو التهاب أو تصبغات قوية. لا تحتاج لأي علاجات دوائية قوية؛ يكفي روتين وقائي بسيط للحفاظ على حاجز البشرة.",
                "spot_treatment": "لا يوجد حاجة لعلاج موضعي دوائي — حافظ فقط على الترطيب وواقي الشمس يومياً.",
                "active_ingredients": [
                    "Ceramides",
                    "Hyaluronic Acid",
                    "Niacinamide 2-5% (Optional)",
                    "Broad-Spectrum SPF 50+",
                ],
                "pharmacy_medications": [
                    {"trade_name": "CeraVe Foaming / Hydrating Cleanser", "active": "Ceramides + Niacinamide", "usage": "غسول يومي لطيف حسب نوع البشرة"},
                    {"trade_name": "Shan Gel / CeraVe Daily Moisturizing Lotion", "active": "Panthenol + Ceramides", "usage": "مرطب خفيف صباحاً ومساءً للحفاظ على توازن البشرة"},
                    {"trade_name": "La Roche-Posay Anthelios / Eucerin SPF 50+", "active": "Broad-Spectrum UV Filters", "usage": "واقي شمس يومي قبل الخروج بـ 15 دقيقة"},
                ],
            },
            "other_not_in_scope": {
                "title": "Out of Scope / Unrecognized Skin Condition",
                "arabic_title": "حالة خارج نطاق العناية بالحبوب (يُنصح باستشارة طبيب)",
                "severity": "Out of Scope",
                "explanation": "الصورة لا تطابق الحالات التي يدعمها هذا القسم (حب الشباب، الرؤوس السوداء، التصبغات، التهيّج البسيط، أو البشرة الصافية)؛ قد تكون حالة جلدية أخرى أو صورة غير واضحة للوجه. حرصاً على سلامتك لن يتم اقتراح أدوية موضعية.",
                "spot_treatment": "تجنب استخدام أي كريمات مقشرة أو مضادات حيوية بدون كشف طبي مباشر.",
                "active_ingredients": ["Gentle Fragrance-Free Cleanser", "Plain Ceramide Moisturizer"],
                "pharmacy_medications": [],
            },
            "uncertain_abstain": {
                "title": "Low Confidence — Please Retake Photo",
                "arabic_title": "الصورة غير واضحة كفاية — يُرجى إعادة التصوير",
                "severity": "Uncertain / Abstain",
                "explanation": "ثقة الموديل أقل من الحد الآمن المطلوب لإعطاء توصية دقيقة، لذلك امتنع النظام عن التخمين. يُرجى التقاط صورة قريبة للوجه في إضاءة طبيعية جيدة بدون فلاتر أو اهتزاز.",
                "spot_treatment": "أعد التقاط صورة واضحة في إضاءة جيدة قبل تطبيق أي روتين علاجي.",
                "active_ingredients": ["Gentle Cleanser", "Basic Moisturizer", "SPF 50+"],
                "pharmacy_medications": [],
            },
        }

        info = dict(catalog.get(condition_key, catalog["inflammatory_acne"]))

        if condition_key in ("other_not_in_scope", "uncertain_abstain"):
            return {
                **info,
                "am_routine": [
                    "اغسل الوجه بغسول لطيف خالي من العطور والصابون.",
                    "استخدم مرطب بسيط خالي من العطور وواقي شمس SPF 50+ عند الخروج.",
                ],
                "pm_routine": [
                    "تنظيف لطيف للوجه بماء فاتر وغسول غير مهيج.",
                    "تجنب تجربة خلطات أو مقشرات قوية لحين التأكد من التشخيص أو إعادة التصوير.",
                ],
                "avoid_list": [
                    "استخدام كريمات كورتيزون أو مقشرات قوية بدون استشارة طبيب جلدية.",
                    "التصوير في إضاءة ضعيفة أو باستخدام فلاتر تجميل تخفي ملمس الجلد.",
                ],
            }

        if condition_key == "clear_skin":
            return {
                **info,
                "am_routine": [
                    "غسول لطيف مناسب لنوع بشرتك (بدون سلفات قاسية).",
                    "مرطب خفيف يدعم حاجز البشرة.",
                    "واقي شمس SPF 50+ يومياً لحماية البشرة من التصبغات.",
                ],
                "pm_routine": [
                    "غسول لطيف لإزالة آثار واقي الشمس والأتربة.",
                    "مرطب مسائي خفيف للحفاظ على ترطيب ونضارة البشرة.",
                ],
                "avoid_list": [
                    "إضافة مقشرات أو علاجات حبوب قوية بدون وجود مشكلة فعلية.",
                    "إهمال واقي الشمس أو النوم بالمكياج.",
                ],
            }

        if skin_type == "Oily" and not use_pregnancy_safe:
            am_routine = [
                "غسول رغوي بـ Salicylic Acid 2% أو Zinc (مثل Effaclar Gel أو Starville) لتقليل إفراز الدهون الصباحي.",
                "سيروم Niacinamide 5-10% لتنظيم المسام وتهدئة الاحمرار.",
                "مرطب جل مائي خفيف خالي من الزيوت (مثل Shan Gel أو Sebaclar Gel).",
                "واقي شمس فلويد جاف الملمس (Mattifying Fluid SPF 50+ مثل Eucerin Oil-Control).",
            ]
            pm_routine = [
                "غسول منظف للمسام بعمق لإزالة الدهون وواقي الشمس.",
                f"الدهان الدوائي الموضعي: {info['spot_treatment']}",
                "مرطب جل خفيف يدعم حاجز البشرة بعد جفاف المرهم بـ 20 دقيقة.",
            ]
        elif skin_type == "Oily" and use_pregnancy_safe:
            am_routine = [
                "غسول جل لطيف بـ Zinc أو Niacinamide خالي من المقشرات القاسية.",
                "سيروم Niacinamide 5% لتنظيم المسام وتهدئة الاحمرار بأمان.",
                "مرطب جل مائي خفيف خالي من الزيوت (مثل Shan Gel أو Panthenol Gel).",
                "واقي شمس فلويد جاف الملمس (Mattifying Fluid SPF 50+).",
            ]
            pm_routine = [
                "غسول لطيف لإزالة الدهون المتراكمة وواقي الشمس.",
                f"الدهان الموضعي الآمن: {info['spot_treatment']}",
                "مرطب جل خفيف يحتوي على Panthenol و Ceramides لدعم حاجز البشرة.",
            ]
        elif skin_type == "Combination":
            am_routine = [
                "غسول جل لطيف متوازن الحموضة (pH 5.5 Gentle Gel Cleanser).",
                "سيروم Niacinamide 5% + Hyaluronic Acid لترطيب الخدود وتوازن منطقة الـ T-Zone.",
                "مرطب لوشن خفيف (Lightweight Lotion).",
                "واقي شمس Gel-Cream SPF 50+ لا يسد المسام.",
            ]
            pm_routine = [
                "تنظيف البشرة بغسول لطيف مع التركيز على الجبهة والأنف (T-Zone).",
                f"الدهان الدوائي على أماكن الحبوب/الآثار فقط: {info['spot_treatment']}",
                "ترطيب منطقة الخدود وحول الفم بكريم مرطب غني بالسيراميد.",
            ]
        else:
            am_routine = [
                "غسول كريمي مرطب بدون رغوة أو سلفات (مثل CeraVe Hydrating أو Cetaphil).",
                "سيروم Hyaluronic Acid + Panthenol B5 على بشرة منداة.",
                "كريم مرطب غني بالـ Ceramides لتعويض جفاف البشرة.",
                "واقي شمس كريمي مرطب أو معدني (Mineral / Hydrating SPF 50+).",
            ]
            pm_routine = [
                "غسول كريمي لطيف يزيل الشوائب دون سحب زيوت البشرة الطبيعية.",
                f"الدهان الدوائي اللطيف (فوق طبقة مرطب خفيفة لحماية البشرة): {info['spot_treatment']}",
                "طبقة من كريم مرمم يحتوي على Panthenol 5% و Ceramides (مثل Cicaplast B5).",
            ]

        if use_pregnancy_safe:
            avoid_list = [
                "عصر أو تفريغ الحبوب باليد (يسبب انتشار البكتيريا وحفر دائمة).",
                "استخدام المقشرات الفيزيائية الخشنة (Scrubs بالحبيبات) على الحبوب الملتهبة.",
                "استخدام أي مشتقات فيتامين A أو مقشرات قوية بدون استشارة الطبيب المتابع للحمل/الرضاعة.",
                "الخروج في الشمس بدون SPF 50+ (يحول مكان الحباية الحمراء إلى بقعة بنية دائمة).",
            ]
            # Defense-in-depth runtime guard ensuring zero retinoid tokens leak into any prescription field
            info["pharmacy_medications"] = [
                m for m in info["pharmacy_medications"]
                if not RETINOID_PATTERN.search(f"{m.get('trade_name', '')} {m.get('active', '')} {m.get('usage', '')}")
            ]
            info["active_ingredients"] = [
                ing for ing in info["active_ingredients"]
                if not RETINOID_PATTERN.search(ing)
            ]
            if RETINOID_PATTERN.search(info["spot_treatment"]):
                info["spot_treatment"] = "كريم Azelaic Acid 20% (Skinoren / Azaderm) مساءً — بديل آمن ومثبت الفعالية."
            pm_routine = [
                (
                    "الدهان الموضعي الآمن: كريم Azelaic Acid 20% (Skinoren / Azaderm) أو Niacinamide 5%."
                    if RETINOID_PATTERN.search(step) else step
                )
                for step in pm_routine
            ]
            am_routine = [
                step for step in am_routine if not RETINOID_PATTERN.search(step)
            ]
        else:
            avoid_list = [
                "عصر أو تفريغ الحبوب باليد (يسبب انتشار البكتيريا وحفر دائمة).",
                "استخدام المقشرات الفيزيائية الخشنة (Scrubs بالحبيبات) على الحبوب الملتهبة.",
                "الجمع بين مشتقات فيتامين A (Differin/Acretin) ومقشرات الأحماض في نفس الليلة.",
                "الخروج في الشمس بدون SPF 50+ (يحول مكان الحباية الحمراء إلى بقعة بنية دائمة).",
                "تنبيه سلامة: مشتقات فيتامين A (Adapalene / Tretinoin) تُمنع تماماً أثناء الحمل أو الرضاعة.",
            ]

        return {
            **info,
            "am_routine": am_routine,
            "pm_routine": pm_routine,
            "avoid_list": avoid_list,
        }


skincare_advisor = SkinCareAdvisorService()
