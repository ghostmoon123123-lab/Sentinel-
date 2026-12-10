/**
 * Encrypted persistence for SENTINEL.
 *
 * Threat model: someone who obtains a copy of the app's files (an unencrypted
 * backup, a forensic dump of an unlocked device, a misconfigured sync) should
 * not be able to read the user's account inventory, notes or monitored emails.
 *
 * Design:
 *  - A random 256-bit AES key is generated once with the platform CSPRNG
 *    (expo-crypto) and stored in the iOS Keychain via expo-secure-store with
 *    `WHEN_UNLOCKED_THIS_DEVICE_ONLY`: it is unreadable while the phone is
 *    locked and is never migrated into backups or onto another device.
 *  - The app state is serialised to JSON, UTF-8 encoded and sealed with
 *    AES-256-GCM (random 96-bit nonce per write, 128-bit auth tag). Tampering
 *    or corruption is detected on read.
 *  - The sealed blob lives in the app's document directory, which iOS Data
 *    Protection additionally encrypts at rest.
 *
 * On web (used only for development previews) SecureStore is unavailable, so
 * the key is kept in localStorage. That is clearly weaker and is documented in
 * the README; the production target is iOS.
 */
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { log } from '@/lib/logger';
import { utf8Decode, utf8Encode } from '@/lib/utf8';

const KEY_NAME = 'sentinel.store-key.v1';
const FILE_NAME = 'sentinel-vault.v1.bin';
const WEB_PREFIX = 'sentinel.web.';

const keychainOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

let keyPromise: Promise<AESEncryptionKey> | null = null;

async function readKeyHex(): Promise<string | null> {
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(WEB_PREFIX + KEY_NAME) ?? null;
  return SecureStore.getItemAsync(KEY_NAME, keychainOptions);
}

async function writeKeyHex(hex: string) {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(WEB_PREFIX + KEY_NAME, hex);
    return;
  }
  await SecureStore.setItemAsync(KEY_NAME, hex, keychainOptions);
}

async function deleteKey() {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.removeItem(WEB_PREFIX + KEY_NAME);
    return;
  }
  await SecureStore.deleteItemAsync(KEY_NAME, keychainOptions);
}

function getKey(): Promise<AESEncryptionKey> {
  if (!keyPromise) {
    keyPromise = (async () => {
      const existing = await readKeyHex();
      if (existing) return AESEncryptionKey.import(existing, 'hex');
      const key = await AESEncryptionKey.generate();
      await writeKeyHex((await key.encoded('hex')) as string);
      return key;
    })();
    keyPromise.catch(() => {
      keyPromise = null;
    });
  }
  return keyPromise;
}

function vaultFile() {
  return new File(Paths.document, FILE_NAME);
}

async function readBlob(): Promise<string | null> {
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(WEB_PREFIX + FILE_NAME) ?? null;
  const file = vaultFile();
  if (!file.exists) return null;
  return file.text();
}

async function writeBlob(blob: string) {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(WEB_PREFIX + FILE_NAME, blob);
    return;
  }
  const file = vaultFile();
  if (!file.exists) file.create({ overwrite: true });
  file.write(blob);
}

async function deleteBlob() {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.removeItem(WEB_PREFIX + FILE_NAME);
    return;
  }
  const file = vaultFile();
  if (file.exists) file.delete();
}

export class VaultCorruptedError extends Error {
  constructor() {
    super('The encrypted data store could not be decrypted.');
    this.name = 'VaultCorruptedError';
  }
}

export async function loadVault(): Promise<string | null> {
  const blob = await readBlob();
  if (!blob) return null;
  const key = await getKey();
  try {
    const sealed = AESSealedData.fromCombined(blob);
    const plain = (await aesDecryptAsync(sealed, key, { output: 'bytes' })) as Uint8Array;
    return utf8Decode(plain);
  } catch (error) {
    log.warn('vault.decrypt-failed', error);
    throw new VaultCorruptedError();
  }
}

/* Writes are coalesced: zustand may emit many updates in quick succession. */
let pending: string | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let chain: Promise<void> = Promise.resolve();

async function sealAndWrite(json: string) {
  const key = await getKey();
  const sealed = await aesEncryptAsync(utf8Encode(json), key);
  const combined = (await sealed.combined('base64')) as string;
  await writeBlob(combined);
}

export function saveVault(json: string) {
  pending = json;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    void flushVault();
  }, 250);
}

export function flushVault(): Promise<void> {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  const json = pending;
  pending = null;
  if (json === null) return chain;
  chain = chain
    .then(() => sealAndWrite(json))
    .catch((error) => log.warn('vault.write-failed', error));
  return chain;
}

/** Irreversibly removes the encrypted store and its key. */
export async function destroyVault() {
  pending = null;
  if (timer) clearTimeout(timer);
  timer = null;
  await chain;
  await deleteBlob();
  await deleteKey();
  keyPromise = null;
}
