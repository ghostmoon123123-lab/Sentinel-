/**
 * Email breach intelligence.
 *
 * Providers, in order of preference:
 *  1. Have I Been Pwned (haveibeenpwned.com) — the reference dataset. The
 *     per-email API requires a paid key, which must never ship inside an app,
 *     so it is only used through SENTINEL's backend when HIBP_API_KEY is set.
 *  2. XposedOrNot (xposedornot.com) — free, open breach-intelligence API with
 *     no key required. Called directly from the device.
 *
 * Only the email address is sent. SENTINEL never asks for or transmits passwords.
 */
import type { BreachRecord } from '@/store/types';

import { fetchApi, fetchJson, HttpError } from './http';
import { getBackendStatus } from './backend';

type XonBreach = {
  breach: string;
  domain?: string;
  details?: string;
  xposed_data?: string;
  xposed_date?: string;
  xposed_records?: number;
  verified?: string;
  password_risk?: string;
};

type XonResponse = {
  ExposedBreaches: { breaches_details: XonBreach[] } | null;
  Error?: string;
};

function cleanDescription(html?: string) {
  if (!html) return undefined;
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .slice(0, 800);
}

/** Map XposedOrNot password_risk to our data classes (it may omit "Passwords"). */
function xonToRecord(b: XonBreach): BreachRecord {
  const classes = (b.xposed_data ?? '').split(';').map((s) => s.trim()).filter(Boolean);
  const risk = (b.password_risk ?? '').toLowerCase();
  if (risk && risk !== 'unknown' && !classes.some((c) => /password/i.test(c))) classes.push('Passwords');
  return {
    name: b.breach,
    domain: b.domain || undefined,
    date: b.xposed_date,
    dataClasses: classes,
    records: b.xposed_records,
    description: cleanDescription(b.details),
    verified: b.verified ? b.verified.toLowerCase() === 'yes' : undefined,
    passwordRisk: b.password_risk,
  };
}

async function checkXposedOrNot(email: string): Promise<BreachRecord[] | null> {
  const url = `https://api.xposedornot.com/v1/breach-analytics?email=${encodeURIComponent(email)}`;
  const data = await fetchJson<XonResponse>(url, { timeoutMs: 15000 });
  const list = data?.ExposedBreaches?.breaches_details;
  if (!list || list.length === 0) return null;
  return list.map(xonToRecord).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
}

type HibpBackendResponse = { breaches: BreachRecord[] | null };

export type BreachCheckResult = { breaches: BreachRecord[] | null; source: 'xposedornot' | 'hibp' };

export async function checkEmailBreaches(email: string): Promise<BreachCheckResult> {
  const status = await getBackendStatus();
  if (status?.integrations.hibp) {
    try {
      const res = await fetchApi<HibpBackendResponse>('/api/breach', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      return { breaches: res.breaches, source: 'hibp' };
    } catch (error) {
      // Fall through to the free provider if the backend is unavailable.
      if (error instanceof HttpError && error.kind === 'rate-limited') throw error;
    }
  }
  return { breaches: await checkXposedOrNot(email), source: 'xposedornot' };
}

/* ───────────── Public breach catalogue (HIBP, free, no key) ───────────── */

export type CatalogBreach = {
  Name: string;
  Title: string;
  Domain: string;
  BreachDate: string;
  AddedDate: string;
  PwnCount: number;
  Description: string;
  DataClasses: string[];
  IsVerified: boolean;
  IsSensitive: boolean;
};

let catalogCache: { at: number; data: CatalogBreach[] } | null = null;

/** Recently added breaches from Have I Been Pwned's free, unauthenticated catalogue. */
export async function recentBreaches(limit = 25): Promise<CatalogBreach[]> {
  if (!catalogCache || Date.now() - catalogCache.at > 6 * 3600_000) {
    const data = await fetchJson<CatalogBreach[]>('https://haveibeenpwned.com/api/v3/breaches', { timeoutMs: 20000 });
    catalogCache = { at: Date.now(), data };
  }
  return [...catalogCache.data]
    .filter((b) => !b.IsSensitive)
    .sort((a, b) => b.AddedDate.localeCompare(a.AddedDate))
    .slice(0, limit)
    .map((b) => ({ ...b, Description: cleanDescription(b.Description) ?? '' }));
}
