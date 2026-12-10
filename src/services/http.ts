/**
 * Small fetch wrapper: timeouts, JSON parsing, typed errors and no logging of
 * request bodies. Every outbound request in SENTINEL goes through here so the
 * policy is enforced in one place (HTTPS only, bounded time).
 */
export class HttpError extends Error {
  constructor(
    message: string,
    public status: number,
    public kind: 'offline' | 'timeout' | 'rate-limited' | 'server' | 'client' | 'parse' = 'server',
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

type Options = RequestInit & { timeoutMs?: number };

export async function fetchJson<T>(url: string, { timeoutMs = 12000, ...init }: Options = {}): Promise<T> {
  if (/^http:\/\//i.test(url)) throw new HttpError('Insecure URLs are not allowed.', 0, 'client');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: controller.signal, headers: { Accept: 'application/json', ...(init.headers ?? {}) } });
  } catch (error) {
    clearTimeout(timer);
    if ((error as Error)?.name === 'AbortError') throw new HttpError('The request timed out.', 0, 'timeout');
    throw new HttpError('Could not reach the service. Check your connection.', 0, 'offline');
  }
  clearTimeout(timer);
  if (res.status === 429) throw new HttpError('The service is rate-limiting requests. Try again in a minute.', 429, 'rate-limited');
  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      if (!res.ok) throw new HttpError(`The service returned an error (${res.status}).`, res.status, res.status >= 500 ? 'server' : 'client');
      throw new HttpError('The service returned an unexpected response.', res.status, 'parse');
    }
  }
  if (!res.ok) {
    const message = (body as { error?: string; message?: string } | null)?.error ?? `The service returned an error (${res.status}).`;
    const err = new HttpError(String(message), res.status, res.status >= 500 ? 'server' : 'client');
    (err as HttpError & { body?: unknown }).body = body;
    throw err;
  }
  return body as T;
}

/**
 * Base for SENTINEL's own backend (Expo Router API routes).
 * In development, relative URLs resolve to the Expo dev server automatically.
 * For production builds set EXPO_PUBLIC_SENTINEL_API_URL to the deployed origin.
 */
export function apiUrl(path: string): string {
  const base = process.env.EXPO_PUBLIC_SENTINEL_API_URL?.replace(/\/$/, '');
  return base ? `${base}${path}` : path;
}

/** Same as fetchJson, but allows the relative/dev-server origin used by API routes. */
export async function fetchApi<T>(path: string, init: Options = {}): Promise<T> {
  const url = apiUrl(path);
  if (/^https:\/\//i.test(url)) return fetchJson<T>(url, init);
  // Relative URL (dev server). The dev server may be plain http on the LAN.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), init.timeoutMs ?? 30000);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal, headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...(init.headers ?? {}) } });
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new HttpError(body?.error ?? `Backend error (${res.status}).`, res.status, res.status === 429 ? 'rate-limited' : res.status >= 500 ? 'server' : 'client');
    return body as T;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if ((error as Error)?.name === 'AbortError') throw new HttpError('The request timed out.', 0, 'timeout');
    throw new HttpError('SENTINEL’s backend is not reachable.', 0, 'offline');
  } finally {
    clearTimeout(timer);
  }
}
