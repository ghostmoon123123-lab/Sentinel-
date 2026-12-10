/**
 * Shared helpers for SENTINEL's API routes (server-only code).
 * Secrets are read from server environment variables and never returned.
 */

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers },
  });

export const fail = (status: number, error: string, headers?: Record<string, string>) => json({ error }, status, headers);

/** Reads a JSON body with a hard size limit. */
export async function readJson<T>(request: Request, maxBytes = 64_000): Promise<T | null> {
  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > maxBytes) return null;
  const text = await request.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

/**
 * Minimal fixed-window rate limiter. In-memory, so it is per server instance;
 * good enough to blunt abuse of a personal deployment. Use a shared store
 * (e.g. Redis/KV) if you run multiple instances.
 */
const windows = new Map<string, { start: number; count: number }>();
export function rateLimited(request: Request, bucket: string, limit: number, windowMs = 60_000): boolean {
  const ip =
    request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'local';
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const w = windows.get(key);
  if (!w || now - w.start > windowMs) {
    windows.set(key, { start: now, count: 1 });
    if (windows.size > 5000) for (const [k, v] of windows) if (now - v.start > windowMs) windows.delete(k);
    return false;
  }
  w.count += 1;
  return w.count > limit;
}

export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

/** Server logs never include request bodies, emails, URLs or keys. */
export function serverLog(event: string, detail?: Record<string, string | number | boolean>) {
  console.log(JSON.stringify({ at: new Date().toISOString(), event, ...detail }));
}
