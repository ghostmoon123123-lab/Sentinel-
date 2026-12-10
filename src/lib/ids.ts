import * as Crypto from 'expo-crypto';

/** Random, non-guessable identifier for local records. */
export function newId(prefix = ''): string {
  const uuid = Crypto.randomUUID();
  return prefix ? `${prefix}_${uuid}` : uuid;
}
