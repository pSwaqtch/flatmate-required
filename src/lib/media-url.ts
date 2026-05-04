const MEDIA_BASE_URL = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || "").replace(/\/+$/, "");

export function resolveMediaUrl(src?: string | null, fallback = "") {
  if (!src) return fallback;
  if (/^https?:\/\//i.test(src)) return src;
  if (src.startsWith("/uploads/") || src.startsWith("uploads/")) {
    if (!MEDIA_BASE_URL) return src.startsWith("/") ? src : `/${src}`;
    return `${MEDIA_BASE_URL}/${src.replace(/^\/+/, "")}`;
  }
  return src;
}
