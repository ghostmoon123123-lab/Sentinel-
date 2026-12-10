/**
 * Offline guidance engine — SENTINEL's non-AI fallback for the assistant.
 *
 * It matches the question to a curated topic and answers from a fixed
 * knowledge base combined with the user's own data. It never pretends to be
 * an AI and never generates free-form claims: every sentence is either
 * written here or derived directly from stored data.
 */
import type { Href } from 'expo-router';

import { twoFactorInfo } from '@/data/catalog';
import type { Assessment } from '@/engine';
import type { WorkspaceData } from '@/store/types';

import { maskEmail } from './validation';

export type Guidance = {
  topic: string;
  text: string;
  facts: string[];
  links: { label: string; href: Href }[];
};

type Ctx = { ws: WorkspaceData; a: Assessment };
type Topic = { id: string; title: string; keywords: (string | RegExp)[]; answer: (c: Ctx) => Omit<Guidance, 'topic'> };

const bullet = (items: string[]) => items.map((i) => `• ${i}`).join('\n');

function twoFaFacts({ ws }: Ctx): string[] {
  if (!ws.accounts.length) return ['You haven’t added any accounts yet, so I can’t see your current two-step setup.'];
  const none = ws.accounts.filter((x) => x.twoFactor === 'none');
  const weak = ws.accounts.filter((x) => x.twoFactor === 'sms' || x.twoFactor === 'email');
  const strong = ws.accounts.filter((x) => x.twoFactor === 'passkey' || x.twoFactor === 'security-key');
  const facts = [`${strong.length} of ${ws.accounts.length} accounts use passkeys or security keys.`];
  if (none.length) facts.push(`No two-step verification on: ${none.map((x) => x.service).join(', ')}.`);
  if (weak.length) facts.push(`SMS or email codes on: ${weak.map((x) => x.service).join(', ')}.`);
  return facts;
}

const TOPICS: Topic[] = [
  {
    id: 'priorities',
    title: 'What to do first',
    keywords: ['first', 'start', 'priority', 'priorities', 'next', 'most important', 'improve', 'raise my score', 'better score', 'focus', 'plan'],
    answer: ({ a }) => {
      const top = a.findings.slice(0, 3);
      if (!top.length) {
        return {
          text:
            a.gaps.length > 0
              ? 'There are no open issues in what you’ve entered. The best next step is to fill in the gaps so SENTINEL can see more of your setup.'
              : 'Nothing urgent stands out in what you’ve entered. Keep software updated, review important accounts once a year, and re-check your email for breaches every few months.',
          facts: a.gaps.slice(0, 3).map((g) => g.title),
          links: [{ label: 'All recommendations', href: '/recommendations' }],
        };
      }
      return {
        text: `Based on what you’ve entered, these will make the biggest difference, in order:\n\n${top.map((r, i) => `${i + 1}. ${r.title} — ${r.action.label.toLowerCase()}.`).join('\n')}\n\nThey’re ordered by severity and how much protection they add, not by how easy they are.`,
        facts: top.map((r) => `${r.severity.toUpperCase()}: ${r.title} (${r.evidence.source.replace('-', ' ')})`),
        links: [
          { label: top[0].title, href: { pathname: '/recommendation/[id]', params: { id: top[0].id } } },
          { label: 'All recommendations', href: '/recommendations' },
        ],
      };
    },
  },
  {
    id: 'score',
    title: 'Your score',
    keywords: ['score', 'calculated', 'rating', 'points', 'why is my', 'coverage', 'methodology'],
    answer: ({ a }) => {
      const scored = a.categories.filter((c) => c.score !== null);
      const lowest = [...scored].sort((x, y) => (x.score ?? 0) - (y.score ?? 0))[0];
      return {
        text:
          a.score === null
            ? 'You don’t have a score yet. Add an account or a device and SENTINEL will start calculating — every point is tied to a specific setting.'
            : `Your score is ${Math.round(a.score)} (${a.band.label}). It’s a weighted average: accounts 35%, devices 25%, breach exposure 20%, privacy 20%. Answers you’re unsure of don’t count against you; they lower coverage instead (yours is ${Math.round(a.coverage * 100)}%).${lowest ? `\n\nYour lowest category is ${lowest.label} at ${Math.round(lowest.score ?? 0)} — that’s where improvements count most.` : ''}\n\nLessons and time in the app never change the score; only real protections do.`,
        facts: scored.map((c) => `${c.label}: ${Math.round(c.score ?? 0)}`),
        links: [{ label: 'How scoring works', href: '/settings/methodology' }],
      };
    },
  },
  {
    id: 'hacked',
    title: 'If an account was hacked',
    keywords: ['hacked', 'compromised', 'took over', 'taken over', 'someone logged', 'someone signed', 'locked out', 'cant log in', "can't log in", 'password changed', 'unauthorized', 'unauthorised'],
    answer: () => ({
      text: `Act in this order:\n\n${bullet([
        'Secure your main email first — it can reset everything else. Change its password from a device you trust and sign out other sessions.',
        'Use the service’s official recovery page (type the address yourself) if you’re locked out.',
        'Change the password on the affected account and anywhere you reused it.',
        'Turn on two-step verification — ideally a passkey or authenticator app.',
        'Check recovery email/phone, forwarding rules and connected apps for anything you didn’t add.',
        'If money is involved, call your bank using the number on your card.',
        'Tell contacts if the account may send scams to them, and report to the service.',
      ])}`,
      facts: [],
      links: [
        { label: 'Incident preparation checklist', href: '/checklist/incident' },
        { label: 'Two-step planner', href: '/tools/two-factor' },
      ],
    }),
  },
  {
    id: 'scammed',
    title: 'If you clicked or paid',
    keywords: ['scammed', 'clicked', 'sent money', 'paid', 'gave my card', 'gave my password', 'gave the code', 'shared the code', 'entered my', 'fell for', 'fraud'],
    answer: () => ({
      text: `Don’t panic — acting quickly makes a real difference:\n\n${bullet([
        'Card or bank details shared, or money sent: call your bank now on the number on your card and ask them to block payments.',
        'Password entered on a fake page: change it immediately on the real site, plus anywhere you reused it, and turn on two-step verification.',
        'A code shared: change that account’s password and sign out all sessions.',
        'App or profile installed at someone’s request: delete it, then update your device.',
        'Only clicked a link and entered nothing: risk is low on an up-to-date iPhone. Close the page and don’t return.',
        'Report the scam to your local fraud reporting service.',
      ])}`,
      facts: [],
      links: [{ label: 'Incident preparation checklist', href: '/checklist/incident' }],
    }),
  },
  {
    id: 'breach',
    title: 'Data breaches',
    keywords: ['breach', 'breached', 'pwned', 'leak', 'leaked', 'exposed', 'dark web', 'data dump'],
    answer: ({ ws }) => {
      const facts = ws.emails.map((e) =>
        e.breaches === undefined
          ? `${maskEmail(e.email)}: not checked yet.`
          : e.breaches === null
            ? `${maskEmail(e.email)}: no known breaches at last check.`
            : `${maskEmail(e.email)}: ${e.breaches.length} known breach${e.breaches.length === 1 ? '' : 'es'}, ${e.breaches.filter((b) => !e.addressed[b.name]).length} not yet addressed.`,
      );
      return {
        text: `A breach means a company holding your data was exposed — not that your phone was hacked. What matters is which data leaked:\n\n${bullet([
          'Passwords: change that password and anywhere you reused it.',
          'Phone numbers or addresses: expect more convincing scam messages.',
          'Security questions: change the answers and treat them like passwords.',
          'Financial data: watch statements and consider a credit freeze.',
        ])}\n\nBreach lookups only find breaches that became public and were indexed, so a clean result is good news, not a guarantee.${ws.emails.length ? '' : '\n\nYou can check an email address from the Exposure tab.'}`,
        facts,
        links: [{ label: 'Check an email address', href: '/exposure' }],
      };
    },
  },
  {
    id: 'phishing',
    title: 'Suspicious messages',
    keywords: ['phishing', 'phish', 'suspicious', 'is this a scam', 'is this real', 'scam text', 'scam email', 'fake email', 'smishing', 'text message', 'link'],
    answer: () => ({
      text: `Three quick tests catch most phishing:\n\n${bullet([
        'Pressure: urgency, threats or a too-good offer.',
        'Request: sign in, pay, share a code, or install something.',
        'Destination: the real domain is the part right before the first single “/” — not the brand name at the start.',
        'Safest habit: don’t use anything in the message. Open the official app or type the address yourself.',
      ])}\n\nYou can paste the message into the analyzer to see its warning signs.`,
      facts: [],
      links: [
        { label: 'Message analyzer', href: '/tools/phishing' },
        { label: 'Check a website', href: '/exposure/website' },
      ],
    }),
  },
  {
    id: 'passkey',
    title: 'Passkeys',
    keywords: ['passkey', 'passkeys', 'passwordless', 'security key', 'yubikey', 'fido'],
    answer: (c) => ({
      text: `A passkey replaces your password with a cryptographic key stored in your iCloud Keychain. You sign in with Face ID, and the key only works on the genuine website — so it can’t be phished or leaked in a breach.\n\nTo add one, open the account’s security settings and look for “Passkeys”. Keep a second sign-in method for recovery.`,
      facts: twoFaFacts(c),
      links: [{ label: 'Two-step planner', href: '/tools/two-factor' }],
    }),
  },
  {
    id: '2fa',
    title: 'Two-step verification',
    keywords: ['2fa', 'mfa', 'two factor', 'two-factor', 'two step', 'two-step', 'authenticator', 'sms code', 'verification code', 'otp'],
    answer: (c) => ({
      text: `Two-step verification means a stolen password isn’t enough. Strongest to weakest:\n\n${bullet([
        `${twoFactorInfo.passkey.label} or ${twoFactorInfo['security-key'].label.toLowerCase()} — phishing-resistant.`,
        `${twoFactorInfo.authenticator.label} — strong; never type its codes into a page you reached from a message.`,
        `${twoFactorInfo.sms.label} — vulnerable to SIM swap, but far better than nothing.`,
      ])}\n\nStart with your email, Apple Account, bank and password manager. Save backup codes before switching.`,
      facts: twoFaFacts(c),
      links: [{ label: 'Two-step planner', href: '/tools/two-factor' }],
    }),
  },
  {
    id: 'password',
    title: 'Passwords',
    keywords: ['password', 'passwords', 'password manager', 'reuse', 'reused', 'same password', 'keychain', 'strong password'],
    answer: ({ ws }) => {
      const notManaged = ws.accounts.filter((x) => x.passwordManager !== 'yes');
      return {
        text: `The biggest password risk is reuse: when one site leaks, attackers try the same email and password everywhere. A password manager (iCloud Keychain or a reputable standalone one) creates and remembers a unique password for every site — and won’t autofill on fake sites.\n\nMemorise only a few: your device passcode, your main email and your password manager. Make those long passphrases. SENTINEL never asks for or stores your passwords.`,
        facts: ws.accounts.length ? [`${ws.accounts.length - notManaged.length} of ${ws.accounts.length} accounts have a unique password in a manager (as you reported).`] : [],
        links: [
          { label: 'Passphrase generator', href: '/tools/passphrase' },
          { label: 'Password strength', href: '/tools/password' },
        ],
      };
    },
  },
  {
    id: 'sim',
    title: 'SIM swap',
    keywords: ['sim swap', 'sim-swap', 'port out', 'phone number', 'carrier', 'mobile provider', 'esim'],
    answer: () => ({
      text: `In a SIM swap, a criminal convinces your mobile carrier to move your number to their SIM, then receives your SMS codes.\n\n${bullet([
        'Set a port-out PIN or account passcode with your carrier.',
        'Move important accounts from SMS codes to passkeys or an authenticator app.',
        'If your phone suddenly shows “No service” for no reason, call your carrier from another phone.',
      ])}`,
      facts: [],
      links: [{ label: 'Incident preparation checklist', href: '/checklist/incident' }],
    }),
  },
  {
    id: 'antivirus',
    title: 'Viruses and scanning',
    keywords: ['virus', 'antivirus', 'anti-virus', 'malware', 'scan my phone', 'scan my iphone', 'infected', 'spyware', 'stalkerware'],
    answer: ({ ws }) => ({
      text: `On iPhone, apps are sandboxed and cannot inspect other apps — so no App Store app, including SENTINEL, can scan your phone for viruses. Pop-ups saying your iPhone is infected are scams.\n\nWhat actually protects an iPhone:\n\n${bullet([
        'Install iOS updates promptly.',
        'Only install apps from the App Store.',
        'Never install configuration profiles from people you don’t trust (Settings › General › VPN & Device Management shows them).',
        'If you suspect someone has physical access or is monitoring you, Apple’s Safety Check (Settings › Privacy & Security) reviews sharing and access.',
      ])}`,
      facts: ws.deviceProbe?.jailbreakSuspected ? ['SENTINEL’s heuristic check found signs this device may be jailbroken, which weakens these protections.'] : [],
      links: [{ label: 'Devices', href: '/devices' }],
    }),
  },
  {
    id: 'lost',
    title: 'Lost or stolen device',
    keywords: ['lost', 'stolen', 'find my', 'theft', 'lost my phone', 'stolen phone', 'stolen device'],
    answer: () => ({
      text: `If a device is lost or stolen:\n\n${bullet([
        'Use Find My (icloud.com/find or another Apple device) to mark it as lost — this locks it and shows a message.',
        'If it holds sensitive data and won’t be recovered, erase it remotely.',
        'Change your Apple Account password from a trusted device and remove the lost device from your account later.',
        'Call your carrier to suspend the SIM, and your bank if payment cards were on it.',
        'On iPhone, turn on Stolen Device Protection in advance (Settings › Face ID & Passcode).',
      ])}`,
      facts: [],
      links: [{ label: 'Devices & lost-device plan', href: '/devices' }],
    }),
  },
  {
    id: 'device',
    title: 'Device security',
    keywords: ['update', 'updates', 'ios', 'iphone', 'ipad', 'mac', 'passcode', 'face id', 'jailbreak', 'encryption', 'backup', 'device'],
    answer: ({ ws, a }) => {
      const p = ws.deviceProbe;
      const facts: string[] = [];
      if (p?.enrolledLevel !== undefined) facts.push(`Verified on this iPhone: ${p.enrolledLevel > 0 ? 'a passcode is set' : 'no passcode is set'}.`);
      if (p?.osVersion) facts.push(`This iPhone runs iOS ${p.osVersion}${p.latestOsVersion ? `; latest available for this model is ${p.latestOsVersion}` : ''}.`);
      const devCat = a.categories.find((c) => c.id === 'devices');
      if (devCat?.score !== null && devCat?.score !== undefined) facts.push(`Device security score: ${Math.round(devCat.score)}.`);
      return {
        text: `The essentials for every device:\n\n${bullet([
          'Automatic updates on, and install updates promptly.',
          'A strong passcode (6+ digits or alphanumeric) with Face ID or Touch ID.',
          'Find My turned on, with a recent backup.',
          'On iPhone, encryption is automatic once a passcode is set.',
          'Don’t jailbreak devices you use for banking or work.',
        ])}`,
        facts,
        links: [{ label: 'Devices', href: '/devices' }],
      };
    },
  },
  {
    id: 'wifi',
    title: 'Public Wi-Fi and VPNs',
    keywords: ['wifi', 'wi-fi', 'public wifi', 'hotspot', 'vpn', 'airport', 'cafe', 'hotel'],
    answer: () => ({
      text: `With HTTPS everywhere, public Wi-Fi is much less risky than it used to be. The real risks are fake hotspots and login pages that phish for passwords.\n\n${bullet([
        'Confirm the exact network name with staff.',
        'Never enter an email or account password into a Wi-Fi sign-in page.',
        'Turn off auto-join for public networks.',
        'Use your phone’s hotspot for sensitive tasks if unsure.',
        'A reputable VPN adds privacy from the network operator but isn’t required for HTTPS sites. Avoid free VPNs with unclear business models.',
      ])}`,
      facts: [],
      links: [{ label: 'Lesson: public Wi-Fi', href: { pathname: '/learn/lesson/[id]', params: { id: 'public-wifi' } } }],
    }),
  },
  {
    id: 'router',
    title: 'Home network',
    keywords: ['router', 'home network', 'wpa', 'wpa3', 'firmware', 'modem'],
    answer: () => ({
      text: `Your router protects every device at home:\n\n${bullet([
        'Change the router’s admin password from the default.',
        'Turn on automatic firmware updates.',
        'Use WPA3 (or WPA2-AES) with a long Wi-Fi password.',
        'Disable WPS and remote administration.',
        'Put smart-home gadgets on a guest network.',
      ])}\n\nSENTINEL can’t inspect your router, so these are manual checks — add your router under Devices to track them.`,
      facts: [],
      links: [{ label: 'Add a device', href: '/device-form' }],
    }),
  },
  {
    id: 'privacy',
    title: 'Privacy',
    keywords: ['privacy', 'tracking', 'track me', 'location', 'permissions', 'ads', 'advertising', 'camera', 'microphone'],
    answer: () => ({
      text: `Give each app only what it needs:\n\n${bullet([
        'Turn off “Allow Apps to Request to Track” (Settings › Privacy & Security › Tracking).',
        'Use “While Using” location and turn off Precise Location where it isn’t needed.',
        'Grant selected photos instead of full library access.',
        'Hide notification previews on the lock screen.',
        'Review permissions twice a year — apps collect access over time.',
      ])}`,
      facts: [],
      links: [{ label: 'Privacy settings audit', href: '/checklist/privacy' }],
    }),
  },
  {
    id: 'footprint',
    title: 'Digital footprint',
    keywords: ['footprint', 'data broker', 'people search', 'google myself', 'personal information', 'remove my', 'online presence', 'doxx', 'dox'],
    answer: () => ({
      text: `Scammers use public details to make messages believable and to guess security answers.\n\n${bullet([
        'Search your name, email and phone number occasionally.',
        'Make social profiles private and review old public posts.',
        'Use data-broker opt-outs where your laws provide them.',
        'Use email aliases for shopping and sign-ups.',
      ])}\n\nSENTINEL doesn’t crawl the web for you — the footprint checklist walks you through checking yourself.`,
      facts: [],
      links: [{ label: 'Footprint checklist', href: '/checklist/footprint' }],
    }),
  },
  {
    id: 'about',
    title: 'About this assistant',
    keywords: ['what can you do', 'who are you', 'help', 'how do you work', 'are you ai', 'are you an ai', 'offline'],
    answer: () => ({
      text: `I’m SENTINEL’s built-in guidance. Right now I’m running offline: I match your question to a prepared topic and combine it with the data you’ve entered. I’m not an AI and I don’t make things up.\n\nAsk me about: what to do first, your score, breaches, suspicious messages, passwords, two-step verification, passkeys, SIM swaps, lost devices, Wi-Fi, privacy, or what to do if you were hacked or scammed.`,
      facts: [],
      links: [{ label: 'Data sources', href: '/settings/integrations' }],
    }),
  },
];

function scoreTopic(q: string, t: Topic): number {
  let s = 0;
  for (const k of t.keywords) {
    if (typeof k === 'string' ? q.includes(k) : k.test(q)) s += typeof k === 'string' ? Math.max(1, k.split(' ').length * 1.5) : 2;
  }
  return s;
}

export function answerOffline(question: string, ctx: Ctx): Guidance {
  const q = ` ${question.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ')} `;
  const ranked = TOPICS.map((t) => ({ t, s: scoreTopic(q, t) }))
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s);
  if (!ranked.length) {
    return {
      topic: 'none',
      text: 'I don’t have a prepared answer for that. I can help with: what to do first, your score, breaches, suspicious messages, passwords, two-step verification, passkeys, SIM swaps, lost devices, Wi-Fi, privacy, and what to do if you were hacked or scammed.',
      facts: [],
      links: [
        { label: 'Learn', href: '/learn' },
        { label: 'Security tools', href: '/tools' },
      ],
    };
  }
  const t = ranked[0].t;
  return { topic: t.title, ...t.answer(ctx) };
}

export const OFFLINE_SUGGESTIONS = ['What should I do first?', 'Why is my score what it is?', 'Was my email in a breach?', 'How do I spot a phishing text?', 'I think I was hacked — what now?'];
