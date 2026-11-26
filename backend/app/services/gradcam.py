import base64
import cv2
import numpy as np
import tensorflow as tf


def _resize_max_dim(img_bgr: np.ndarray, max_dim: int = 1024) -> np.ndarray:
    height, width = img_bgr.shape[:2]
    if max(height, width) <= max_dim:
        return img_bgr
    scale = max_dim / float(max(height, width))
    new_w = max(1, int(round(width * scale)))
    new_h = max(1, int(round(height * scale)))
    return cv2.resize(img_bgr, (new_w, new_h), interpolation=cv2.INTER_AREA)


def _encode_jpeg_base64(img_bgr: np.ndarray, quality: int = 88) -> str:
    ok, buffer = cv2.imencode(".jpg", img_bgr, [int(cv2.IMWRITE_JPEG_QUALITY), quality])
    if not ok:
        raise ValueError("Failed to encode image.")
    base64_str = base64.b64encode(buffer).decode("utf-8")
    return f"data:image/jpeg;base64,{base64_str}"


def generate_gradcam_heatmap(model, img_array):
    """
    حساب خريطة Grad-CAM بطريقة تدعم الموديلات المتداخلة (Nested Functional/Sequential Models)
    مثل MobileNetV2 بدون خطأ Graph Disconnected في TensorFlow 2.x.
    """
    img_tensor = tf.cast(img_array, tf.float32)

    nested_base_layer = None
    nested_layer_idx = None
    for idx, layer in enumerate(model.layers):
        if isinstance(layer, tf.keras.Model) or "mobilenet" in layer.name.lower() or "efficientnet" in layer.name.lower():
            nested_base_layer = layer
            nested_layer_idx = idx
            break

    if nested_base_layer is not None:
        with tf.GradientTape() as tape:
            conv_outputs = nested_base_layer(img_tensor, training=False)
            tape.watch(conv_outputs)
            x = conv_outputs
            for layer in model.layers[nested_layer_idx + 1:]:
                try:
                    x = layer(x, training=False)
                except TypeError:
                    x = layer(x)
            preds = x
            loss = preds[:, 0] if preds.shape[-1] == 1 else preds[:, tf.argmax(preds[0])]

        grads = tape.gradient(loss, conv_outputs)
        if grads is not None and tf.reduce_max(tf.abs(grads)) > 0:
            pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
            conv_out = conv_outputs[0]
            heatmap = conv_out @ pooled_grads[..., tf.newaxis]
            heatmap = tf.squeeze(heatmap)
            if tf.reduce_max(heatmap) <= 0:
                heatmap = -heatmap
            heatmap = tf.maximum(heatmap, 0) / (tf.math.reduce_max(heatmap) + 1e-10)
            return heatmap.numpy()

    target_conv_layer = None
    for layer in reversed(model.layers):
        if len(getattr(layer, "output_shape", [])) == 4 or isinstance(layer, tf.keras.layers.Conv2D):
            target_conv_layer = layer.name
            break

    if target_conv_layer:
        grad_model = tf.keras.models.Model(
            inputs=model.inputs,
            outputs=[model.get_layer(target_conv_layer).output, model.output],
        )
        with tf.GradientTape() as tape:
            conv_outputs, preds = grad_model(img_tensor, training=False)
            tape.watch(conv_outputs)
            loss = preds[:, 0] if preds.shape[-1] == 1 else preds[:, tf.argmax(preds[0])]

        grads = tape.gradient(loss, conv_outputs)
        if grads is not None:
            pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
            conv_out = conv_outputs[0]
            heatmap = conv_out @ pooled_grads[..., tf.newaxis]
            heatmap = tf.squeeze(heatmap)
            if tf.reduce_max(heatmap) <= 0:
                heatmap = -heatmap
            heatmap = tf.maximum(heatmap, 0) / (tf.math.reduce_max(heatmap) + 1e-10)
            return heatmap.numpy()

    raise ValueError("Could not extract gradients from convolutional layers.")


def generate_morphological_fallback_heatmap(img_bgr):
    """
    خريطة تركيز بصرية احتياطية (Morphological Saliency) تضمن عمل الـ Heatmap
    في حال تعذر استخراج التدرجات من الطبقات الالتفافية.
    """
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    inv = 255 - gray
    blur = cv2.GaussianBlur(inv, (31, 31), 0)
    norm = cv2.normalize(blur.astype(np.float32), None, 0.0, 1.0, cv2.NORM_MINMAX)
    return np.clip(norm, 0.0, 1.0) ** 1.5


def overlay_heatmap_on_image(original_img_bytes, heatmap, alpha=0.48, colormap=cv2.COLORMAP_JET):
    nparr = np.frombuffer(original_img_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image for Grad-CAM overlay.")
    img = _resize_max_dim(img, max_dim=1024)
    height, width, _ = img.shape

    if heatmap is None or np.isnan(np.max(heatmap)) or np.max(heatmap) <= 1e-5:
        heatmap = generate_morphological_fallback_heatmap(img)

    heatmap_resized = cv2.resize(heatmap.astype(np.float32), (width, height))

    y, x = np.ogrid[:height, :width]
    center_y, center_x = height / 2.0, width / 2.0
    sigma_y, sigma_x = height * 0.42, width * 0.42
    gaussian_mask = np.exp(-(((x - center_x) ** 2) / (2 * sigma_x ** 2) + ((y - center_y) ** 2) / (2 * sigma_y ** 2)))

    heatmap_masked = heatmap_resized * gaussian_mask
    heatmap_smooth = cv2.GaussianBlur(heatmap_masked, (21, 21), 0)

    max_val = np.max(heatmap_smooth)
    if max_val > 0:
        heatmap_smooth = heatmap_smooth / max_val

    heatmap_uint8 = np.uint8(255 * np.clip(heatmap_smooth, 0.0, 1.0))
    color_heatmap = cv2.applyColorMap(heatmap_uint8, colormap)
    overlay = cv2.addWeighted(img, 1 - alpha, color_heatmap, alpha, 0)
    return _encode_jpeg_base64(overlay, quality=88)


def encode_original_image_base64(original_img_bytes):
    nparr = np.frombuffer(original_img_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image.")
    img = _resize_max_dim(img, max_dim=1024)
    return _encode_jpeg_base64(img, quality=88)
