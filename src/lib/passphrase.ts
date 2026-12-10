import { EFF_WORDS } from '@/data/eff-wordlist';

import { secureRandomInt } from './random';

export type PassphraseOptions = {
  words: number;
  separator: '-' | ' ' | '.' | '_';
  capitalize: boolean;
  includeNumber: boolean;
};

export type Passphrase = { value: string; entropyBits: number };

/**
 * Generates a diceware-style passphrase from the EFF large wordlist using a
 * CSPRNG. Entropy is exact for the generation method (not an estimate):
 * log2(7776) ≈ 12.9 bits per word, plus log2(10 × words) for the digit.
 * Capitalising every word is deterministic and adds no entropy.
 */
export function generatePassphrase(opts: PassphraseOptions): Passphrase {
  const n = Math.min(10, Math.max(3, Math.round(opts.words)));
  const words = Array.from({ length: n }, () => EFF_WORDS[secureRandomInt(EFF_WORDS.length)]);
  const shaped = opts.capitalize ? words.map((w) => w[0].toUpperCase() + w.slice(1)) : words;
  let entropy = n * Math.log2(EFF_WORDS.length);
  if (opts.includeNumber) {
    const at = secureRandomInt(n);
    shaped[at] = `${shaped[at]}${secureRandomInt(10)}`;
    entropy += Math.log2(10 * n);
  }
  return { value: shaped.join(opts.separator), entropyBits: entropy };
}
