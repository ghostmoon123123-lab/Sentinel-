import { fail, json, rateLimited, readJson, serverLog } from '@/server/util';

/**
 * Google Safe Browsing v4 Lookup API. Requires GOOGLE_SAFE_BROWSING_API_KEY.
 * Note: Google's terms restrict the Lookup API to non-commercial use; use the
 * Web Risk API for commercial deployments.
 */
export async function POST(request: Request) {
  const key = process.env.GOOGLE_SAFE_BROWSING_API_KEY;
  if (!key) return fail(501, 'Safe Browsing is not configured on this server.');
  if (rateLimited(request, 'url', 30)) return fail(429, 'Too many checks. Try again in a minute.', { 'retry-after': '60' });

  const body = await readJson<{ url?: unknown }>(request, 4_000);
  const raw = typeof body?.url === 'string' ? body.url.trim() : '';
  let url: URL;
  try {
    url = new URL(raw);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('protocol');
  } catch {
    return fail(400, 'A valid http(s) URL is required.');
  }

  const res = await fetch(`https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      client: { clientId: 'sentinel-personal-security', clientVersion: '1.0.0' },
      threatInfo: {
        threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
        platformTypes: ['ANY_PLATFORM'],
        threatEntryTypes: ['URL'],
        threatEntries: [{ url: url.toString() }],
      },
    }),
  }).catch(() => null);

  if (!res || !res.ok) {
    serverLog('safebrowsing.error', { status: res?.status ?? 0 });
    return fail(502, 'Safe Browsing lookup failed.');
  }
  const data = (await res.json()) as { matches?: { threatType: string }[] };
  const types = [...new Set((data.matches ?? []).map((m) => m.threatType))];
  return json({ matches: types.map((threatType) => ({ threatType })) });
}
