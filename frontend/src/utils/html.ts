/** Escape untrusted text before interpolating into printable HTML report popups. */
export function escapeHtml(value: unknown): string {
  const str = String(value ?? "");
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Allow only safe image URLs/data URIs inside generated report HTML <img> tags. */
export function safeImageSrc(value: unknown): string {
  const str = String(value ?? "").trim();
  if (!str) return "";
  if (/^data:image\/(?:png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/i.test(str)) {
    return str;
  }
  if (/^https?:\/\/[^\s"'<>]+$/i.test(str) || /^\/(?!\/)[^\s"'<>]*$/.test(str)) {
    return str;
  }
  return "";
}
