import { resolveMediaUrl } from "@/lib/media-url";

const BROKEN_IMAGE_URLS = new Set([
  "https://images.unsplash.com/photo-1536376074432-bf1340112449?q=80&w=2070",
]);

export function safeImageUrl(src?: string | null, fallback = "") {
  if (!src) return fallback;
  if (BROKEN_IMAGE_URLS.has(src)) return fallback;
  return resolveMediaUrl(src, fallback);
}
