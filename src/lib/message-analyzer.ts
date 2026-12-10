/**
 * On-device phishing / scam message analyzer.
 *
 * Looks for the persuasion patterns and link tricks that are common in
 * phishing and scam messages. It is deliberately explainable: every point
 * comes from a named signal the user can read. It cannot know whether a
 * message is genuine — only whether it shows common warning signs — and the
 * UI says so. Nothing is sent anywhere.
 */
import { analyseStructure, type Signal } from '@/services/domain-intel';

import { parseWebTarget } from './validation';

export type MessageSignal = {
  id: string;
  title: string;
  detail: string;
  weight: number;
  excerpt?: string;
};

export type FoundLink = { raw: string; host: string; signals: Signal[] };

export type MessageAnalysis = {
  level: 'high' | 'medium' | 'low' | 'none';
  headline: string;
  signals: MessageSignal[];
  links: FoundLink[];
  score: number;
};

type Rule = { id: string; title: string; detail: string; weight: number; patterns: RegExp[]; unless?: RegExp };

const RULES: Rule[] = [
  {
    id: 'urgency',
    title: 'Urgency or a deadline',
    detail: 'Pressure to act quickly stops you from checking. Real organisations rarely need action within hours.',
    weight: 2,
    patterns: [/\b(urgent|immediately|right away|asap|within \d+ ?(hours?|hrs?|minutes?|mins?)|final (notice|warning|reminder)|last chance|expires? (today|soon|in)|act now|today only)\b/i],
  },
  {
    id: 'threat',
    title: 'Threat of loss or trouble',
    detail: 'Messages that threaten suspension, fines, arrest or lost parcels are designed to scare you into acting.',
    weight: 2,
    patterns: [/\b(suspend(ed)?|deactivat(ed|ion)|locked|blocked|closed|terminated|disabled|will be (returned|deleted|cancell?ed)|legal action|arrest|warrant|penalt(y|ies)|unusual (sign-?in|activity))\b/i],
  },
  {
    id: 'credentials',
    title: 'Asks you to sign in or verify details',
    detail: 'Links that ask you to “verify” or “confirm” an account are the most common way passwords are stolen. Sign in through the official app instead.',
    weight: 3,
    patterns: [/\b(verify|confirm|validate|update|re-?activate|unlock)\b.{0,30}\b(account|identity|details|information|password|login|payment|card|billing)\b/i, /\b(log ?in|sign ?in)\b.{0,25}\b(link|below|here|now)\b/i, /\benter your (password|pin|passcode|card|details)\b/i, /\b(sign|log) ?in (with your|to (view|see|access|open|download))\b/i],
  },
  {
    id: 'code',
    title: 'Asks for a verification code',
    detail: 'No genuine company or contact ever needs you to send them a one-time code. Whoever asks is usually signing in as you.',
    weight: 4,
    patterns: [/\b(send|share|forward|read|tell|give)\b.{0,30}\b(code|otp|pin|passcode)\b/i, /\bcode\b.{0,40}\b(by mistake|in error|accidentally)\b/i],
    // Genuine one-time-code texts warn you *not* to share them.
    unless: /\b(don'?t|do not|never)\s+(share|send|give|tell)\b(?![\s\S]{0,80}\b(send|share|forward|read)\s+(it|the code|this code)\s+(back|to))/i,
  },
  {
    id: 'payment',
    title: 'Requests a payment or fee',
    detail: 'Small “customs”, “redelivery” or “unpaid toll” fees are bait to collect full card details.',
    weight: 2,
    patterns: [/\b(pay|payment|fee|charge|owe|outstanding|unpaid|settle|refund)\b.{0,40}([£$€]\s?\d|\d+[.,]\d{2})/i, /([£$€]\s?\d+[.,]?\d*).{0,40}\b(fee|due|unpaid|charge|customs|toll)\b/i],
  },
  {
    id: 'irreversible',
    title: 'Gift cards, crypto or wire transfer',
    detail: 'Scammers prefer payment methods that cannot be reversed. Legitimate businesses and agencies don’t ask for gift cards.',
    weight: 4,
    patterns: [/\b(gift ?cards?|itunes card|google play card|steam card|bitcoin|btc|crypto(currency)?|usdt|wire transfer|western union|moneygram)\b/i],
  },
  {
    id: 'safe-account',
    title: '“Safe account” or money-moving request',
    detail: 'Banks never ask you to move money to protect it. This is a hallmark of bank-impersonation fraud.',
    weight: 4,
    patterns: [/\b(safe|secure|holding|protected) account\b/i, /\b(transfer|move) (your )?(money|funds|savings)\b/i],
  },
  {
    id: 'prize',
    title: 'Prize, refund or too-good-to-be-true offer',
    detail: 'Unexpected winnings, refunds or guaranteed returns are classic lures.',
    weight: 2,
    patterns: [/\b(you('ve| have)? won|winner|congratulations|claim your|free (gift|iphone|prize)|lottery|guaranteed (return|profit)|tax refund|you are eligible)\b/i],
  },
  {
    id: 'remote',
    title: 'Asks you to install remote-access software',
    detail: 'Remote-access apps give a stranger full control of your device. Real support doesn’t cold-contact you to install them.',
    weight: 4,
    patterns: [/\b(anydesk|teamviewer|quick ?support|rustdesk|ultraviewer|screen ?share|remote access)\b/i],
  },
  {
    id: 'new-number',
    title: '“New number” from a family member or friend',
    detail: 'A message from an unknown number claiming to be a relative, especially followed by a money request, is a common scam. Call their old number to check.',
    weight: 3,
    patterns: [/\b(hi|hey|hello) (mum|mom|dad|mother|father|grandma|grandpa)\b/i, /\b(new number|lost my phone|broke my phone|dropped my phone|phone (is )?broken)\b/i],
  },
  {
    id: 'channel',
    title: 'Moves you to another app or channel',
    detail: 'Scammers move conversations to WhatsApp, Telegram or private email to avoid platform protections.',
    weight: 1,
    patterns: [/\b(whatsapp|telegram|signal|text me (at|on)|contact me (at|on)|message me on)\b/i],
  },
  {
    id: 'generic',
    title: 'Generic greeting',
    detail: 'Organisations you have accounts with usually know your name.',
    weight: 1,
    patterns: [/\b(dear (customer|user|client|member|sir|madam|account holder|valued))\b/i],
  },
  {
    id: 'secrecy',
    title: 'Asks you to keep it secret',
    detail: 'Requests for secrecy prevent you from checking with someone else.',
    weight: 2,
    patterns: [/\b(keep (this|it) (confidential|secret|between us)|don'?t tell (anyone|anybody)|do not discuss)\b/i],
  },
  {
    id: 'call',
    title: 'Asks you to call a number in the message',
    detail: 'Calling a number given in a message connects you to whoever sent it. Use the number on your card or the official website.',
    weight: 2,
    patterns: [/\b(call|ring|phone|contact)\b.{0,60}(\+?\d[\d\s().-]{7,}\d)/i],
  },
  {
    id: 'attachment',
    title: 'Mentions a risky attachment',
    detail: 'Invoices or documents as .zip, .html, .htm, .iso or macro files are common ways to deliver malware or fake login pages.',
    weight: 2,
    patterns: [/\.(zip|rar|7z|iso|img|html?|exe|scr|js|vbs|docm|xlsm)\b/i],
  },
];

const URL_RE = /\b((?:https?:\/\/|www\.)[^\s<>"')]+|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|info|io|co|uk|de|fr|app|link|top|xyz|shop|online|site|click|help|support|live|me|ly|gl|cc|us|biz|vip|icu|cn|ru|tk|ml|ga|cf|gq)(?:\/[^\s<>"')]*)?)/gi;

function excerpt(text: string, re: RegExp): string | undefined {
  const m = re.exec(text);
  if (!m) return undefined;
  const start = Math.max(0, m.index - 12);
  const end = Math.min(text.length, m.index + m[0].length + 12);
  return `${start > 0 ? '…' : ''}${text.slice(start, end).replace(/\s+/g, ' ').trim()}${end < text.length ? '…' : ''}`;
}

export function extractLinks(text: string): FoundLink[] {
  const out: FoundLink[] = [];
  const seen = new Set<string>();
  for (const m of text.matchAll(URL_RE)) {
    const raw = m[0].replace(/[.,;:!?]+$/, '');
    if (raw.includes('@')) continue;
    const t = parseWebTarget(raw);
    if (!t || seen.has(t.host)) continue;
    seen.add(t.host);
    out.push({ raw, host: t.host, signals: analyseStructure(t) });
  }
  return out.slice(0, 5);
}

export function analyseMessage(text: string): MessageAnalysis {
  const input = text.slice(0, 5000).replace(/[\u2018\u2019]/g, "'");
  const signals: MessageSignal[] = [];
  for (const rule of RULES) {
    if (rule.unless?.test(input)) continue;
    const hit = rule.patterns.find((p) => p.test(input));
    if (hit) signals.push({ id: rule.id, title: rule.title, detail: rule.detail, weight: rule.weight, excerpt: excerpt(input, new RegExp(hit.source, hit.flags.replace('g', ''))) });
  }

  const links = extractLinks(input);
  for (const l of links) {
    const worst = l.signals.filter((s) => s.level === 'danger' || s.level === 'warning');
    if (worst.length) {
      signals.push({
        id: `link:${l.host}`,
        title: `Suspicious link: ${l.host}`,
        detail: worst.map((s) => s.title).join(' · '),
        weight: worst.some((s) => s.level === 'danger') ? 3 : 2,
      });
    }
  }
  if (links.length && signals.some((s) => s.id === 'credentials' || s.id === 'payment')) {
    signals.push({
      id: 'link-action',
      title: 'Combines a link with a request',
      detail: 'A link plus a request to sign in or pay is the core of most phishing. Go to the service yourself instead of using the link.',
      weight: 3,
    });
  }

  signals.sort((a, b) => b.weight - a.weight);
  const score = signals.reduce((s, x) => s + x.weight, 0);
  const strongest = signals[0]?.weight ?? 0;
  const level = score >= 7 || strongest >= 4 ? 'high' : score >= 4 ? 'medium' : score > 0 ? 'low' : 'none';
  const headline = {
    high: 'Strong warning signs',
    medium: 'Several warning signs',
    low: 'A minor warning sign',
    none: 'No common warning signs found',
  }[level];
  return { level, headline, signals, links, score };
}
