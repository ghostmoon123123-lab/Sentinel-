import { useState } from 'react';

import { haptic } from '@/lib/haptics';
import { useSentinel } from '@/store';

import { deviceDefaults, probeThisDevice } from './device-probe';

/**
 * Runs the automatic checks SENTINEL can legitimately perform on this device
 * (passcode/biometric enrolment, OS version, latest-release lookup,
 * jailbreak heuristics) and records the result against "this device".
 */
export function useThisDeviceCheck() {
  const upsertDevice = useSentinel((s) => s.upsertDevice);
  const setProbe = useSentinel((s) => s.setDeviceProbe);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const result = await probeThisDevice();
      setProbe(result);
      const existing = useSentinel.getState().data[useSentinel.getState().workspace].devices.find((d) => d.isThisDevice);
      if (!existing) {
        const d = deviceDefaults();
        upsertDevice({ ...d, osVersion: result.osVersion ?? d.osVersion, model: result.modelName ?? d.model, isThisDevice: true });
      } else {
        upsertDevice({ ...existing, osVersion: result.osVersion ?? existing.osVersion });
      }
      haptic.success();
    } finally {
      setBusy(false);
    }
  };

  return { run, busy };
}
