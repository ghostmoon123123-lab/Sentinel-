import * as Crypto from 'expo-crypto';

/**
 * Uniform cryptographically secure integer in [0, max) using rejection
 * sampling, so no value is more likely than another (no modulo bias).
 */
export function secureRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0 || max > 2 ** 32) throw new RangeError('max out of range');
  const limit = Math.floor(2 ** 32 / max) * max;
  const buf = new Uint32Array(1);
  for (;;) {
    Crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % max;
  }
}
