/**
 * Website & domain reputation.
 *
 * Combines:
 *  - Offline structural analysis of the address (look-alikes, hidden
 *    destinations, IP hosts…). Heuristic — labelled "Estimated".
 *  - RDAP registration data (rdap.org → the authoritative registry). Free, no key.
 *  - DNS over HTTPS (Cloudflare) for resolution and email-authentication records.
 *  - Google Safe Browsing through SENTINEL's backend, only if configured.
 *
 * SENTINEL never declares a site "safe": it reports which signals were found by
 * which check, and which checks could not run.
 */
import type { EvidenceSource } from '@/engine/types';
import { nowIso } from '@/lib/dates';
import { parseWebTarget, registrableDomain, type ParsedTarget } from '@/lib/validation';

import { getBackendStatus } from './backend';
import { fetchApi, fetchJson } from './http';

export type SignalLevel = 'danger' | 'warning' | 'info' | 'ok';

export type Signal = {
  id: string;
  level: SignalLevel;
  title: string;
  detail: string;
  source: EvidenceSource;
  provider: string;
};

export type CheckRun = { name: string; provider: string; status: 'done' | 'unavailable' | 'failed'; note?: string };

export type ReputationReport = {
  input: string;
  host: string;
  domain: string;
  checkedAt: string;
  signals: Signal[];
  checks: CheckRun[];
  verdict: { level: 'high-risk' | 'caution' | 'no-signals'; title: string; detail: string };
  registeredAt?: string;
};

/* ───────────── Offline structural analysis ───────────── */

const BRANDS: Record<string, string[]> = {
  apple: ['apple.com', 'icloud.com'],
  icloud: ['icloud.com', 'apple.com'],
  paypal: ['paypal.com', 'paypal.me'],
  google: ['google.com', 'youtube.com', 'gmail.com', 'goo.gl'],
  gmail: ['gmail.com', 'google.com'],
  microsoft: ['microsoft.com', 'live.com', 'office.com', 'microsoftonline.com', 'outlook.com'],
  outlook: ['outlook.com', 'live.com', 'microsoft.com'],
  office365: ['office.com', 'microsoft.com'],
  amazon: ['amazon.com', 'amazon.co.uk', 'amazon.de', 'amazon.ca', 'amazon.in', 'amazon.fr', 'amazon.co.jp', 'amazon.com.au'],
  netflix: ['netflix.com'],
  facebook: ['facebook.com', 'fb.com', 'meta.com'],
  instagram: ['instagram.com'],
  whatsapp: ['whatsapp.com', 'whatsapp.net'],
  linkedin: ['linkedin.com'],
  dhl: ['dhl.com', 'dhl.de'],
  fedex: ['fedex.com'],
  ups: ['ups.com'],
  usps: ['usps.com'],
  chase: ['chase.com'],
  wellsfargo: ['wellsfargo.com'],
  bankofamerica: ['bankofamerica.com'],
  coinbase: ['coinbase.com'],
  binance: ['binance.com'],
  dropbox: ['dropbox.com'],
  docusign: ['docusign.com', 'docusign.net'],
  adobe: ['adobe.com'],
  irs: ['irs.gov'],
  hmrc: ['gov.uk'],
  steam: ['steampowered.com', 'steamcommunity.com'],
};

const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly', 'shorturl.at', 'rb.gy', 't.ly', 'tiny.cc']);
const ABUSED_TLDS = new Set(['zip', 'mov', 'top', 'xyz', 'click', 'link', 'cam', 'rest', 'gq', 'tk', 'ml', 'cf', 'ga', 'work', 'support', 'country', 'kim', 'loan', 'win', 'bid']);
const LURE_WORDS = ['login', 'log-in', 'signin', 'sign-in', 'verify', 'verification', 'secure', 'account', 'update', 'wallet', 'support', 'unlock', 'billing', 'refund', 'invoice', 'confirm'];

const BRAND_SUFFIXES = ['id', 'login', 'signin', 'support', 'verify', 'secure', 'account', 'accounts', 'pay', 'help', 'billing', 'security'];

function normaliseHomoglyphs(s: string) {
  return s.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/\$/g, 's');
}

export function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

export function analyseStructure(t: ParsedTarget): Signal[] {
  const out: Signal[] = [];
  const provider = 'SENTINEL pattern analysis (on device)';
  const add = (s: Omit<Signal, 'source' | 'provider'>) => out.push({ ...s, source: 'estimated', provider });
  const domain = registrableDomain(t.host);
  const label = domain.split('.')[0];
  const tld = t.host.split('.').pop() ?? '';

  if (t.url?.username || /@/.test(t.input.replace(/^[a-z]+:\/\//i, '').split('/')[0])) {
    add({ id: 'userinfo', level: 'danger', title: 'Hidden real destination', detail: 'Everything before the "@" in this address is ignored by browsers. The link actually goes to the part after it — a classic disguise.' });
  }
  if (t.isIp) {
    add({ id: 'ip', level: 'warning', title: 'Uses a raw IP address', detail: 'Legitimate services almost always use a domain name. Phishing kits often link straight to an IP address.' });
  }
  if (t.url?.protocol === 'http:' && /^http:\/\//i.test(t.input)) {
    add({ id: 'http', level: 'warning', title: 'Not encrypted (HTTP)', detail: 'Anything you type on an http:// page can be read or altered in transit. Never enter passwords or payment details.' });
  }
  if (t.host.split('.').some((p) => p.startsWith('xn--'))) {
    add({ id: 'punycode', level: 'warning', title: 'Internationalised domain name', detail: 'This name uses non-Latin characters encoded as "xn--". They are sometimes used to imitate familiar brands with look-alike letters.' });
  }
  if (!t.isIp) {
    for (const [brand, official] of Object.entries(BRANDS)) {
      if (official.includes(domain)) continue;
      // A brand counts as "mentioned" only as a whole token ("paypal-login") or
      // brand + account word ("appleid"), so "pineapple.com" is not flagged.
      const tokens = t.host.split(/[.-]/);
      const inHost = tokens.some((tok) => tok === brand || BRAND_SUFFIXES.some((s) => tok === brand + s));
      const norm = normaliseHomoglyphs(label);
      const lookalike = norm !== label ? norm === brand : brand.length >= 6 && label !== brand && editDistance(label, brand) === 1;
      if (lookalike) {
        add({ id: `lookalike-${brand}`, level: 'danger', title: `Looks like "${brand}" but is not`, detail: `The domain "${domain}" is a near-copy of ${official[0]}. Look-alike domains are a hallmark of phishing.` });
        break;
      }
      if (inHost && label !== brand) {
        add({ id: `brand-${brand}`, level: 'danger', title: `Mentions ${brand} on someone else’s domain`, detail: `The address contains "${brand}", but the actual domain is "${domain}", not ${official.join(' or ')}. Anyone can put a brand name in a subdomain or path.` });
        break;
      }
      if (label === brand) {
        add({ id: `brand-tld-${brand}`, level: 'info', title: `Not ${brand}’s main domain`, detail: `${brand}’s main domains are ${official.join(', ')}. Many companies also own country domains, so this may be legitimate — check that it matches what you expect.` });
        break;
      }
    }
  }
  if (SHORTENERS.has(domain)) {
    add({ id: 'shortener', level: 'info', title: 'Link shortener', detail: 'The real destination is hidden. Shorteners are used legitimately, but also to disguise malicious links.' });
  }
  if (ABUSED_TLDS.has(tld)) {
    add({ id: 'tld', level: 'info', title: `".${tld}" domain`, detail: 'This top-level domain is cheap and disproportionately used in abuse reports. It is not proof of anything on its own.' });
  }
  const labels = t.host.split('.');
  if (labels.length >= 5) {
    add({ id: 'deep', level: 'info', title: 'Unusually many subdomains', detail: 'Long chains of subdomains can push the real domain out of view on a phone screen.' });
  }
  const hyphens = (label.match(/-/g) ?? []).length;
  const lure = LURE_WORDS.filter((w) => t.host.includes(w));
  if (lure.length && (hyphens >= 1 || labels.length >= 4)) {
    add({ id: 'lure', level: 'warning', title: 'Account-themed words in the domain', detail: `Contains "${lure.slice(0, 3).join('", "')}". Real services rarely put words like these in their domain name.` });
  }
  return out;
}

/* ───────────── RDAP registration age ───────────── */

type Rdap = { events?: { eventAction: string; eventDate: string }[]; status?: string[] };

export async function registrationInfo(domain: string): Promise<{ registeredAt?: string; status: string[] }> {
  const data = await fetchJson<Rdap>(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
    timeoutMs: 12000,
    headers: { Accept: 'application/rdap+json, application/json' },
  });
  const reg = data.events?.find((e) => e.eventAction === 'registration')?.eventDate;
  return { registeredAt: reg, status: data.status ?? [] };
}

/* ───────────── DNS over HTTPS ───────────── */

type DohAnswer = { name: string; type: number; data: string };
type DohResponse = { Status: number; AD?: boolean; Answer?: DohAnswer[] };

export async function dnsQuery(name: string, type: 'A' | 'AAAA' | 'MX' | 'TXT') {
  return fetchJson<DohResponse>(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`, {
    timeoutMs: 8000,
    headers: { Accept: 'application/dns-json' },
  });
}

export type EmailAuthPosture = {
  domain: string;
  mx: string[];
  spf?: string;
  spfPolicy?: 'hard-fail' | 'soft-fail' | 'neutral' | 'pass-all' | 'none';
  dmarc?: string;
  dmarcPolicy?: 'reject' | 'quarantine' | 'none';
  dnssec: boolean;
};

const txt = (a: DohAnswer) => a.data.replace(/^"|"$/g, '').replace(/"\s*"/g, '');

/** SPF/DMARC/MX records for a domain — used for email-domain security checks. */
export async function emailAuthPosture(domain: string): Promise<EmailAuthPosture> {
  const [mx, rootTxt, dmarcTxt] = await Promise.all([dnsQuery(domain, 'MX'), dnsQuery(domain, 'TXT'), dnsQuery(`_dmarc.${domain}`, 'TXT')]);
  const spf = (rootTxt.Answer ?? []).filter((a) => a.type === 16).map(txt).find((t) => /^v=spf1/i.test(t));
  const dmarc = (dmarcTxt.Answer ?? []).filter((a) => a.type === 16).map(txt).find((t) => /^v=DMARC1/i.test(t));
  const spfPolicy = !spf ? 'none' : /-all\b/.test(spf) ? 'hard-fail' : /~all\b/.test(spf) ? 'soft-fail' : /\+all\b/.test(spf) ? 'pass-all' : 'neutral';
  const p = dmarc?.match(/;\s*p=(\w+)/i)?.[1]?.toLowerCase();
  const dmarcPolicy = p === 'reject' || p === 'quarantine' || p === 'none' ? p : undefined;
  return {
    domain,
    mx: (mx.Answer ?? []).filter((a) => a.type === 15).map((a) => a.data.split(' ').pop()?.replace(/\.$/, '') ?? a.data),
    spf,
    spfPolicy,
    dmarc,
    dmarcPolicy,
    dnssec: Boolean(rootTxt.AD),
  };
}

/* ───────────── Full report ───────────── */

export async function checkWebsite(raw: string): Promise<ReputationReport> {
  const t = parseWebTarget(raw);
  if (!t) throw new Error('Enter a web address such as example.com or https://example.com/page.');
  const domain = t.isIp ? t.host : registrableDomain(t.host);
  const signals = analyseStructure(t);
  const checks: CheckRun[] = [{ name: 'Address pattern analysis', provider: 'On device', status: 'done' }];
  let registeredAt: string | undefined;

  const tasks: Promise<void>[] = [];

  if (!t.isIp) {
    tasks.push(
      registrationInfo(domain)
        .then(({ registeredAt: r, status }) => {
          registeredAt = r;
          checks.push({ name: 'Domain registration (RDAP)', provider: 'rdap.org → registry', status: 'done' });
          const provider = 'Domain registry via RDAP';
          if (r) {
            const days = Math.floor((Date.now() - Date.parse(r)) / 86_400_000);
            if (days < 30) signals.push({ id: 'age', level: 'danger', title: `Registered ${days} day${days === 1 ? '' : 's'} ago`, detail: 'Most phishing domains are used within days of registration. Established businesses rarely use brand-new domains.', source: 'verified', provider });
            else if (days < 180) signals.push({ id: 'age', level: 'warning', title: `Registered ${Math.round(days / 30)} months ago`, detail: 'A fairly new domain. Not suspicious by itself, but worth weighing with other signals.', source: 'verified', provider });
            else signals.push({ id: 'age', level: 'ok', title: `Registered in ${new Date(r).getFullYear()}`, detail: `The domain has existed for about ${Math.max(1, Math.round(days / 365))} year(s). Age alone does not make a site trustworthy.`, source: 'verified', provider });
          }
          if (status.some((s) => /hold/i.test(s))) {
            signals.push({ id: 'hold', level: 'warning', title: 'Domain is on hold', detail: 'Registries put domains on hold when they are disputed, unpaid or reported for abuse.', source: 'verified', provider });
          }
        })
        .catch(() => {
          checks.push({ name: 'Domain registration (RDAP)', provider: 'rdap.org', status: 'unavailable', note: 'No RDAP data for this domain or the service was unreachable.' });
        }),
    );

    tasks.push(
      Promise.all([dnsQuery(t.host, 'A'), dnsQuery(t.host, 'AAAA')])
        .then(([a, aaaa]) => {
          checks.push({ name: 'DNS resolution', provider: 'Cloudflare DNS over HTTPS', status: 'done' });
          const resolves = (a.Answer ?? []).length + (aaaa.Answer ?? []).length > 0;
          if (a.Status === 3) signals.push({ id: 'nx', level: 'info', title: 'Domain does not exist', detail: 'DNS reports no such domain. The link is broken, mistyped or already taken down.', source: 'verified', provider: 'Cloudflare DNS' });
          else if (!resolves) signals.push({ id: 'noaddr', level: 'info', title: 'No web address records', detail: 'The domain exists but does not currently point to a web server.', source: 'verified', provider: 'Cloudflare DNS' });
        })
        .catch(() => {
          checks.push({ name: 'DNS resolution', provider: 'Cloudflare DNS over HTTPS', status: 'failed', note: 'DNS lookup failed.' });
        }),
    );
  }

  tasks.push(
    (async () => {
      const status = await getBackendStatus();
      if (!status?.integrations.safeBrowsing) {
        checks.push({ name: 'Threat list lookup', provider: 'Google Safe Browsing', status: 'unavailable', note: 'Not configured on SENTINEL’s backend (requires an API key).' });
        return;
      }
      try {
        const res = await fetchApi<{ matches: { threatType: string }[] }>('/api/url-check', { method: 'POST', body: JSON.stringify({ url: t.url?.toString() ?? raw }) });
        checks.push({ name: 'Threat list lookup', provider: 'Google Safe Browsing', status: 'done' });
        for (const m of res.matches) {
          signals.push({ id: `gsb-${m.threatType}`, level: 'danger', title: `Listed as ${m.threatType.toLowerCase().replace(/_/g, ' ')}`, detail: 'Google Safe Browsing currently lists this address as dangerous.', source: 'verified', provider: 'Google Safe Browsing' });
        }
        if (!res.matches.length) signals.push({ id: 'gsb-clear', level: 'ok', title: 'Not on Google’s threat lists', detail: 'Google Safe Browsing has no current listing. New phishing sites often are not listed yet.', source: 'verified', provider: 'Google Safe Browsing' });
      } catch {
        checks.push({ name: 'Threat list lookup', provider: 'Google Safe Browsing', status: 'failed', note: 'The lookup failed.' });
      }
    })(),
  );

  await Promise.all(tasks);

  const order = { danger: 0, warning: 1, info: 2, ok: 3 };
  signals.sort((a, b) => order[a.level] - order[b.level]);
  const dangers = signals.filter((s) => s.level === 'danger').length;
  const warnings = signals.filter((s) => s.level === 'warning').length;
  const verdict: ReputationReport['verdict'] =
    dangers > 0
      ? { level: 'high-risk', title: 'Strong warning signs', detail: 'Do not sign in, pay or download anything here. If it claims to be a company you use, go to that company’s site by typing its address yourself.' }
      : warnings > 0
        ? { level: 'caution', title: 'Proceed with caution', detail: 'Some signals are unusual. They are not proof of a scam, so weigh them with how you got this link.' }
        : { level: 'no-signals', title: 'No warning signs found', detail: 'None of the checks below raised a concern. This is not a guarantee that the site is safe — new scam sites can look clean.' };
  return { input: raw, host: t.host, domain, checkedAt: nowIso(), signals, checks, verdict, registeredAt };
}
