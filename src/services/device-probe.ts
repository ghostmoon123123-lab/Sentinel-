/**
 * Checks SENTINEL can legitimately run on the iPhone it is installed on.
 *
 * What we CAN determine with public iOS APIs:
 *  - Whether a device passcode / biometrics is enrolled (LocalAuthentication).
 *  - OS name, version and hardware model identifier (expo-device).
 *  - The latest iOS version Apple publishes for this model, from Apple's public
 *    software-update catalogue (gdmf.apple.com), to verify "up to date".
 *  - An experimental jailbreak heuristic (expo-device).
 *
 * What we CANNOT do (and never claim to): inspect other apps, read their data,
 * scan the file system, detect malware, or read protected system settings such
 * as Find My, iCloud Backup or Stolen Device Protection. Those stay manual.
 */
import * as Device from 'expo-device';
import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

import { compareVersions } from '@/engine/checks/devices';
import { nowIso } from '@/lib/dates';
import { log } from '@/lib/logger';
import type { DeviceProbe } from '@/store/types';

import { fetchJson } from './http';

type GdmfAsset = { ProductVersion: string; SupportedDevices?: string[] };
type GdmfResponse = { PublicAssetSets?: { iOS?: GdmfAsset[] }; AssetSets?: { iOS?: GdmfAsset[] } };

/** Latest iOS version Apple lists for a model identifier such as "iPhone17,1". */
export async function latestIosFor(modelId: string): Promise<string | null> {
  const data = await fetchJson<GdmfResponse>('https://gdmf.apple.com/v2/pmv', { timeoutMs: 12000 });
  const sets = [...(data.PublicAssetSets?.iOS ?? []), ...(data.AssetSets?.iOS ?? [])];
  const versions = sets
    .filter((s) => typeof s.ProductVersion === 'string' && (!s.SupportedDevices || s.SupportedDevices.includes(modelId)))
    .map((s) => s.ProductVersion);
  if (!versions.length) return null;
  return versions.sort(compareVersions).at(-1) ?? null;
}

export async function probeThisDevice(): Promise<DeviceProbe> {
  const probe: DeviceProbe = {
    checkedAt: nowIso(),
    osName: Device.osName ?? undefined,
    osVersion: Device.osVersion ?? undefined,
    modelId: Device.modelId ?? undefined,
    modelName: Device.modelName ?? undefined,
  };
  if (Platform.OS === 'web') return probe;

  try {
    probe.enrolledLevel = await LocalAuthentication.getEnrolledLevelAsync();
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    probe.biometricKind = !enrolled
      ? 'none'
      : types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)
        ? 'face'
        : types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)
          ? 'fingerprint'
          : types.includes(LocalAuthentication.AuthenticationType.IRIS)
            ? 'iris'
            : 'none';
  } catch (error) {
    log.warn('probe.local-auth', error);
  }

  try {
    probe.jailbreakSuspected = Device.isDevice ? await Device.isRootedExperimentalAsync() : false;
  } catch {
    probe.jailbreakSuspected = undefined;
  }

  if (Platform.OS === 'ios' && probe.modelId && Device.isDevice) {
    try {
      const latest = await latestIosFor(probe.modelId);
      probe.latestOsVersion = latest ?? undefined;
      probe.latestOsSource = latest ? 'apple-gdmf' : 'unavailable';
    } catch (error) {
      log.warn('probe.gdmf', error);
      probe.latestOsSource = 'unavailable';
    }
  } else {
    probe.latestOsSource = 'unavailable';
  }
  return probe;
}

export function deviceDefaults() {
  const isTablet = Device.deviceType === Device.DeviceType.TABLET;
  return {
    name: Device.deviceName ?? (isTablet ? 'This iPad' : 'This iPhone'),
    kind: isTablet ? ('tablet' as const) : ('phone' as const),
    platform: Platform.OS === 'ios' ? (isTablet ? ('ipados' as const) : ('ios' as const)) : Platform.OS === 'android' ? ('android' as const) : ('other' as const),
    osVersion: Device.osVersion ?? undefined,
    model: Device.modelName ?? undefined,
  };
}
