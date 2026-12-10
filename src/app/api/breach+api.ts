import type { BreachRecord } from '@/store/types';
import { EMAIL_RE, fail, json, rateLimited, readJson, serverLog } from '@/server/util';

type HibpBreach = {
  Name: string;
  Title: string;
  Domain: string;
  BreachDate: string;
  PwnCount: number;
  Description: string;
  DataClasses: string[];
  IsVerified: boolean;
};

const strip = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').slice(0, 800);

/**
 * Have I Been Pwned breached-account lookup (API v3). Requires HIBP_API_KEY.
 * Only the email address is sent to HIBP; it is not logged or stored here.
 */
export async function POST(request: Request) {
  const key = process.env.HIBP_API_KEY;
  if (!key) return fail(501, 'Breach lookups through Have I Been Pwned are not configured on this server.');
  if (rateLimited(request, 'breach', 10)) return fail(429, 'Too many lookups. Try again in a minute.', { 'retry-after': '60' });

  const body = await readJson<{ email?: unknown }>(request, 2_000);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!EMAIL_RE.test(email) || email.length > 254) return fail(400, 'A valid email address is required.');

  const res = await fetch(`https://haveibeenpwned.com/api/v3/breachedaccount/${encodeURIComponent(email)}?truncateResponse=false`, {
    headers: { 'hibp-api-key': key, 'user-agent': 'SENTINEL-personal-security-app' },
  }).catch(() => null);

  if (!res) return fail(502, 'Could not reach Have I Been Pwned.');
  if (res.status === 404) return json({ breaches: null });
  if (res.status === 429) return fail(429, 'Have I Been Pwned rate limit reached. Try again shortly.', { 'retry-after': res.headers.get('retry-after') ?? '10' });
  if (!res.ok) {
    serverLog('hibp.error', { status: res.status });
    return fail(502, 'Have I Been Pwned returned an error.');
  }
  const data = (await res.json()) as HibpBreach[];
  const breaches: BreachRecord[] = data
    .map((b) => ({
      name: b.Title || b.Name,
      domain: b.Domain || undefined,
      date: b.BreachDate,
      dataClasses: b.DataClasses ?? [],
      records: b.PwnCount,
      description: strip(b.Description ?? ''),
      verified: b.IsVerified,
    }))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  return json({ breaches: breaches.length ? breaches : null });
}
