/** Input validation helpers. All user input passes through these before use. */

const EMAIL_RE = /^[A-Z0-9._%+-]{1,64}@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,63}$/i;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const v = normalizeEmail(raw);
  return v.length <= 254 && EMAIL_RE.test(v);
}

export function emailDomain(email: string): string {
  return normalizeEmail(email).split('@')[1] ?? '';
}

/** Mask an email for display in shared/AI contexts: j•••@gmail.com */
export function maskEmail(email: string): string {
  const [user, domain] = normalizeEmail(email).split('@');
  if (!domain) return '•••';
  return `${user.slice(0, 1)}•••@${domain}`;
}

/** Clamp free text and strip control characters. */
export function cleanText(raw: string, max = 500): string {
  // eslint-disable-next-line no-control-regex
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, max);
}

const HOST_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/;

export type ParsedTarget = {
  input: string;
  url?: URL;
  host: string;
  isIp: boolean;
};

/**
 * Parse something a user pasted (URL, bare domain, or "www.example.com/path")
 * into a hostname. Returns null if it cannot be a public web address.
 */
export function parseWebTarget(raw: string): ParsedTarget | null {
  const input = raw.trim();
  if (!input || input.length > 2048 || /\s/.test(input)) return null;
  let candidate = input;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)) candidate = `http://${candidate}`;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol)) return null;
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[');
  if (!isIp && !HOST_RE.test(host)) return null;
  return { input, url, host, isIp };
}

/** Registrable domain approximation (last two labels, or three for common 2-level suffixes). */
const TWO_LEVEL = new Set([
  'co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'net.au', 'org.au', 'co.nz', 'co.jp',
  'com.br', 'com.mx', 'co.in', 'co.za', 'com.sg', 'com.tr', 'com.cn', 'com.hk',
]);

export function registrableDomain(host: string): string {
  const parts = host.split('.');
  if (parts.length <= 2) return host;
  const lastTwo = parts.slice(-2).join('.');
  if (TWO_LEVEL.has(lastTwo)) return parts.slice(-3).join('.');
  return lastTwo;
}
