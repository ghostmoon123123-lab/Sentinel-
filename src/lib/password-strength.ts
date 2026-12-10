/**
 * On-device password strength estimator.
 *
 * Runs entirely locally; the password is never stored, logged or sent. The
 * model is a simplified pattern matcher in the spirit of zxcvbn: it breaks
 * the password into the cheapest sequence of guessable pieces (common
 * passwords, dictionary words with leetspeak and capitalisation, years,
 * keyboard walks, sequences, repeats) and brute-force characters, and sums
 * their cost in bits. It deliberately errs on the side of caution, and the UI
 * presents results as estimates.
 */

// Most common passwords, roughly in order of frequency (public leak corpora).
const COMMON_PASSWORDS = `123456 password 123456789 12345678 12345 qwerty 1234567 111111 123123 abc123 password1 1234567890 iloveyou 000000 1234 qwerty123 dragon 654321 monkey 123321 letmein 666666 1q2w3e4r football 1qaz2wsx baseball welcome sunshine princess master shadow superman 7777777 michael admin trustno1 hello 121212 qazwsx starwars login whatever passw0rd zaq12wsx freedom ashley bailey qwertyuiop 696969 charlie aa123456 donald mustang access 555555 batman jordan23 hunter2 hunter ninja azerty solo loveme 888888 flower hottie jessica 159753 password123 secret summer winter autumn spring love lovely 1q2w3e 987654321 computer tigger cheese jennifer pokemon matrix killer soccer hockey ranger buster thomas robert harley andrew daniel pepper ginger jordan joshua maggie samsung google apple chocolate cookie butterfly purple orange banana chelsea liverpool arsenal yankees cowboys dallas changeme default guest test test123 temp temp123 pass pass123 abcd1234 qwer1234 asdf1234 asdfgh asdfghjkl zxcvbnm 11111111 00000000 147258369 789456123 1111 2000 abcdef`.split(' ');

// Common English words and names that appear in passwords.
const COMMON_WORDS = `the and love you baby angel girl boy blue red green black white pink gold silver star sun moon sky fire water earth heart happy family friend friends money power magic music dance party sweet honey sugar candy kitty puppy dog cat tiger lion bear wolf eagle horse dragon monkey rabbit fish bird chicken pizza coffee beer summer winter spring autumn january february march april june july august september october november december monday friday sunday house home school church jesus god angel devil hell heaven peace dream forever always never secret private admin user login welcome hello goodbye yellow orange purple diamond crystal pearl ruby rose lily daisy flower garden ocean river beach island mountain forest city london paris berlin tokyo newyork america england france germany spain italy canada mexico brazil india china japan korea russia football soccer baseball basketball hockey tennis golf rugby cricket chelsea arsenal united real madrid barcelona liverpool yankees lakers mike john david james robert michael william richard joseph thomas charles chris daniel matthew anthony mark paul steven andrew kevin brian george edward ronald timothy jason jeffrey ryan jacob gary nicholas eric jonathan stephen larry justin scott brandon benjamin samuel frank gregory raymond alexander patrick jack dennis jerry tyler aaron jose adam henry nathan douglas zachary peter kyle walter ethan jeremy harold keith christian roger noah gerald carl terry sean austin arthur lawrence jesse dylan bryan joe jordan billy bruce albert willie gabriel logan alan juan wayne roy ralph randy eugene vincent russell elijah louis bobby philip johnny mary patricia jennifer linda elizabeth barbara susan jessica sarah karen nancy lisa betty margaret sandra ashley kimberly emily donna michelle dorothy carol amanda melissa deborah stephanie rebecca sharon laura cynthia kathleen amy shirley angela helen anna brenda pamela nicole emma samantha katherine christine debra rachel catherine carolyn janet ruth maria heather diane virginia julie joyce victoria olivia kelly christina lauren joan evelyn judith megan cheryl andrea hannah martha jacqueline frances gloria ann teresa kathryn sara janice jean alice madison doris abigail julia judy grace denise amber marilyn beverly danielle theresa sophia marie diana brittany natalie isabella charlotte rose alexis kayla computer internet google apple samsung windows iphone android facebook instagram twitter netflix spotify amazon office work company letmein access master shadow killer hunter ninja pirate zombie batman superman spiderman pokemon starwars matrix`.split(' ');

const RANK = new Map<string, number>();
COMMON_PASSWORDS.forEach((w, i) => RANK.set(w, i + 1));
const WORD_RANK = new Map<string, number>();
COMMON_WORDS.forEach((w, i) => {
  if (!WORD_RANK.has(w)) WORD_RANK.set(w, i + 1 + 200);
});

const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890', 'qazwsxedc', '!@#$%^&*()'];
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', $: 's', '!': 'i', '+': 't' };

export type StrengthLevel = 0 | 1 | 2 | 3 | 4;

export type StrengthResult = {
  bits: number;
  level: StrengthLevel;
  label: 'Very weak' | 'Weak' | 'Fair' | 'Strong' | 'Very strong';
  offline: string;
  online: string;
  warnings: string[];
  suggestions: string[];
  patterns: string[];
};

function poolBits(ch: string): number {
  if (/[a-z]/.test(ch)) return Math.log2(26);
  if (/[A-Z]/.test(ch)) return Math.log2(26);
  if (/[0-9]/.test(ch)) return Math.log2(10);
  if (/[\x20-\x7e]/.test(ch)) return Math.log2(33);
  return Math.log2(100); // other Unicode
}

function deleet(s: string): string {
  return s
    .toLowerCase()
    .split('')
    .map((c) => LEET[c] ?? c)
    .join('');
}

type Piece = { end: number; bits: number; pattern?: string };

function wordLike(w: string): boolean {
  const vowels = (w.match(/[aeiouy]/g) ?? []).length;
  return vowels / w.length >= 0.25 && !/[^aeiouy]{4,}/.test(w) && !/[aeiouy]{3,}/.test(w);
}

/** Candidate matches starting at index i. */
function matchesAt(pw: string, i: number): Piece[] {
  const out: Piece[] = [];
  const lower = pw.toLowerCase();

  // Dictionary words (with leetspeak and capitalisation variants), length >= 3.
  for (let j = Math.min(pw.length, i + 16); j >= i + 3; j--) {
    const raw = pw.slice(i, j);
    const plain = raw.toLowerCase();
    const un = deleet(raw);
    const rank = RANK.get(plain) ?? RANK.get(un) ?? WORD_RANK.get(plain) ?? WORD_RANK.get(un);
    if (rank) {
      let bits = Math.log2(rank + 1);
      if (raw !== plain) bits += raw[0] !== raw[0].toLowerCase() && raw.slice(1) === raw.slice(1).toLowerCase() ? 1 : 3;
      if (un !== plain) bits += 2;
      out.push({ end: j, bits: Math.max(bits, 1), pattern: RANK.has(plain) || RANK.has(un) ? 'common password' : 'dictionary word' });
    }
  }

  // Pronounceable, word-like runs. Attackers use dictionaries far larger than
  // ours, so assume any such run could be one of ~50,000 words.
  for (let j = Math.min(pw.length, i + 12); j >= i + 4; j--) {
    const raw = pw.slice(i, j);
    const un = deleet(raw);
    if (!/^[a-z]+$/.test(un) || !wordLike(un)) continue;
    const plain = raw.toLowerCase();
    const substitutions = [...plain].filter((c, k) => c !== un[k]).length;
    const capitalisedOnly = raw.slice(1) === raw.slice(1).toLowerCase();
    // Random-looking mixes of case and symbols are not words.
    if (substitutions > 2 || !capitalisedOnly) continue;
    let bits = Math.log2(50_000);
    if (raw !== plain) bits += 1;
    if (substitutions) bits += 2 * substitutions;
    out.push({ end: j, bits, pattern: 'word-like' });
  }

  // Years 1900–2039.
  const year = /^(19\d\d|20[0-3]\d)/.exec(pw.slice(i));
  if (year) out.push({ end: i + 4, bits: Math.log2(140), pattern: 'year' });

  // Repeats (aaa, 1111).
  let r = i + 1;
  while (r < pw.length && pw[r] === pw[i]) r++;
  if (r - i >= 3) out.push({ end: r, bits: poolBits(pw[i]) + Math.log2(r - i), pattern: 'repeated characters' });

  // Sequences (abc, 4321).
  let s = i + 1;
  const step = pw.charCodeAt(i + 1) - pw.charCodeAt(i);
  if (Math.abs(step) === 1) {
    while (s < pw.length && pw.charCodeAt(s) - pw.charCodeAt(s - 1) === step) s++;
    if (s - i >= 3) out.push({ end: s, bits: Math.log2(26) + Math.log2(s - i) + 1, pattern: 'sequence' });
  }

  // Keyboard walks along a row (qwerty, asdf).
  for (const row of KEYBOARD_ROWS) {
    const start = row.indexOf(lower[i]);
    if (start < 0) continue;
    let k = 1;
    while (i + k < pw.length && row[start + k] === lower[i + k]) k++;
    if (k >= 4) out.push({ end: i + k, bits: Math.log2(row.length) + Math.log2(k) + 2, pattern: 'keyboard pattern' });
  }

  // Brute force single character.
  out.push({ end: i + 1, bits: poolBits(pw[i]) });
  return out;
}

function humanTime(seconds: number): string {
  if (seconds < 1) return 'instantly';
  const units: [number, string][] = [
    [60, 'second'],
    [60, 'minute'],
    [24, 'hour'],
    [30.4, 'day'],
    [12, 'month'],
    [100, 'year'],
  ];
  let v = seconds;
  for (const [n, name] of units) {
    if (v < n) {
      const r = Math.round(v);
      return `${r} ${name}${r === 1 ? '' : 's'}`;
    }
    v /= n;
  }
  return v < 10 ? `${Math.round(v)} centur${Math.round(v) === 1 ? 'y' : 'ies'}` : 'centuries';
}

export function estimateStrength(pw: string): StrengthResult {
  const n = pw.length;
  // Dynamic programming: cheapest decomposition.
  const best: { bits: number; prev: number; pattern?: string }[] = Array.from({ length: n + 1 }, () => ({ bits: Infinity, prev: -1 }));
  best[0] = { bits: 0, prev: -1 };
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(best[i].bits)) continue;
    for (const m of matchesAt(pw, i)) {
      // Each additional piece costs a little (the attacker must guess the structure).
      const cost = best[i].bits + m.bits + (i > 0 ? 1 : 0);
      if (cost < best[m.end].bits) best[m.end] = { bits: cost, prev: i, pattern: m.pattern };
    }
  }

  const patterns = new Set<string>();
  for (let k = n; k > 0 && best[k].prev >= 0; k = best[k].prev) if (best[k].pattern) patterns.add(best[k].pattern!);

  const bits = n === 0 ? 0 : best[n].bits;
  const guesses = 2 ** bits / 2;
  const offlineSec = guesses / 1e10; // fast hash, GPU rig
  const onlineSec = guesses / 10; // rate-limited login form

  const level: StrengthLevel = bits < 28 ? 0 : bits < 40 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
  const label = (['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'] as const)[level];

  const warnings: string[] = [];
  const suggestions: string[] = [];
  if (RANK.has(pw.toLowerCase()) || RANK.has(deleet(pw))) warnings.push('This is one of the most common passwords. It would be guessed almost immediately.');
  else if (patterns.has('common password')) warnings.push('Contains a very common password.');
  if (level < 3 && (patterns.has('dictionary word') || patterns.has('word-like'))) warnings.push('Contains words or names. Attackers try dictionary words first, including with letter swaps like “@” for “a” — a passphrase needs several random words to be strong.');
  if (patterns.has('keyboard pattern')) warnings.push('Keyboard patterns like “qwerty” are easy to guess.');
  if (patterns.has('sequence')) warnings.push('Sequences like “abc” or “123” add very little.');
  if (patterns.has('repeated characters')) warnings.push('Repeated characters add very little.');
  if (patterns.has('year')) warnings.push('Years — especially recent ones or birth years — are easy to guess.');
  if (n > 0 && n < 12) suggestions.push('Use at least 12–16 characters; length matters more than symbols.');
  if (level < 3) suggestions.push('Try a passphrase of 5 or more random words from the generator.');
  if (level >= 3) suggestions.push('Make sure it is unique to one account, and keep it in a password manager.');

  return {
    bits: Math.round(bits * 10) / 10,
    level,
    label,
    offline: humanTime(offlineSec),
    online: humanTime(onlineSec),
    warnings,
    suggestions,
    patterns: [...patterns],
  };
}
