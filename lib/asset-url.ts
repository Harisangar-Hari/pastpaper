/**
 * Converts a stored image URL into an absolute URL the export renderers can fetch.
 * Relative /api/files/... URLs are local uploads; absolute URLs are Vercel Blob (or another host).
 */
export function resolveAssetUrl(url: string, origin: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("/")) return `${origin.replace(/\/$/, "")}${url}`;
  return `${origin.replace(/\/$/, "")}/${url}`;
}

export function getRequestOrigin(req: Request): string {
  const headers = req.headers;
  const proto = headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const host = headers.get("x-forwarded-host")?.split(",")[0]?.trim() || headers.get("host");
  if (host) return `${proto || "http"}://${host}`;
  try {
    return new URL(req.url).origin;
  } catch {
    return process.env.NEXTAUTH_URL || "http://localhost:3000";
  }
}
