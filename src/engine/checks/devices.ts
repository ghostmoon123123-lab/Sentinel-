import { controlsFor, deviceControls } from '@/data/catalog';
import type { Device, DeviceControlId, DeviceProbe, Tri } from '@/store/types';

import type { CheckResult, Control, EvidenceSource, SecurityCheck, Severity } from '../types';

type Rec = CheckResult['recommendations'][number];

/** Compare dotted version strings. Returns -1, 0, 1. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d > 0 ? 1 : -1;
  }
  return 0;
}

type Resolved = { value: Tri; evidence: EvidenceSource; detail: string; confidence: 'high' | 'medium' | 'low' };

/**
 * Resolve a control's state. For the iPhone running SENTINEL, measurements
 * SENTINEL made itself take precedence over what the user reported.
 */
export function resolveControl(device: Device, control: DeviceControlId, probe?: DeviceProbe): Resolved {
  const reported = device.controls[control]?.value ?? 'unknown';
  const fromUser: Resolved = {
    value: reported,
    evidence: reported === 'unknown' ? 'unavailable' : 'user-reported',
    detail: reported === 'unknown' ? 'Not answered yet.' : 'Reported by you.',
    confidence: 'high',
  };
  if (!device.isThisDevice || !probe) return fromUser;

  if (control === 'screen-lock' && probe.enrolledLevel !== undefined) {
    const on = probe.enrolledLevel > 0;
    return {
      value: on ? 'yes' : 'no',
      evidence: 'verified',
      detail: on
        ? 'SENTINEL confirmed with iOS that a device passcode is set.'
        : 'iOS reports that no device passcode is set.',
      confidence: 'high',
    };
  }
  if (control === 'encryption' && probe.enrolledLevel !== undefined) {
    const on = probe.enrolledLevel > 0;
    return {
      value: on ? 'yes' : 'no',
      evidence: 'estimated',
      detail: on
        ? 'iOS Data Protection encrypts storage with a key derived from your passcode. Inferred from the verified passcode check.'
        : 'Without a passcode, iOS Data Protection cannot fully protect your data.',
      confidence: 'high',
    };
  }
  if (control === 'os-updated' && probe.osVersion && probe.latestOsVersion) {
    const current = compareVersions(probe.osVersion, probe.latestOsVersion) >= 0;
    return {
      value: current ? 'yes' : 'no',
      evidence: 'verified',
      detail: current
        ? `Running ${probe.osName ?? 'iOS'} ${probe.osVersion}, the latest version Apple lists for this model.`
        : `Running ${probe.osName ?? 'iOS'} ${probe.osVersion}; Apple lists ${probe.latestOsVersion} for this model.`,
      confidence: 'high',
    };
  }
  return fromUser;
}

const FAIL_SEVERITY: Record<DeviceControlId, (d: Device) => Severity> = {
  'screen-lock': (d) => (d.kind === 'phone' || d.kind === 'tablet' ? 'critical' : d.kind === 'laptop' || d.kind === 'desktop' ? 'high' : 'medium'),
  'os-updated': (d) => (['phone', 'tablet', 'laptop', 'desktop', 'router'].includes(d.kind) ? 'high' : 'medium'),
  'auto-updates': () => 'medium',
  encryption: (d) => (d.kind === 'laptop' || d.kind === 'phone' || d.kind === 'tablet' ? 'high' : 'medium'),
  'find-my': () => 'medium',
  backups: () => 'medium',
  firewall: () => 'low',
  'router-admin-password': () => 'high',
  'router-firmware': () => 'high',
  'router-wpa3': () => 'medium',
};

const TITLES: Record<DeviceControlId, (name: string) => string> = {
  'screen-lock': (n) => `Set a screen lock on ${n}`,
  'os-updated': (n) => `Update ${n}`,
  'auto-updates': (n) => `Turn on automatic updates for ${n}`,
  encryption: (n) => `Encrypt ${n}`,
  'find-my': (n) => `Enable Find My for ${n}`,
  backups: (n) => `Back up ${n}`,
  firewall: (n) => `Turn on the firewall on ${n}`,
  'router-admin-password': (n) => `Change the admin password on ${n}`,
  'router-firmware': (n) => `Update ${n} firmware`,
  'router-wpa3': (n) => `Strengthen Wi-Fi security on ${n}`,
};

export const devicesCheck: SecurityCheck = {
  id: 'devices',
  category: 'devices',
  run({ ws }) {
    const controls: Control[] = [];
    const recommendations: Rec[] = [];

    if (ws.devices.length === 0) {
      recommendations.push({
        id: 'gap:devices:none',
        kind: 'gap',
        category: 'devices',
        severity: 'info',
        title: 'Add your devices',
        summary: 'Device security cannot be assessed until you add a device.',
        explanation:
          'Start with this iPhone — SENTINEL can check some settings on it automatically. Then add laptops, tablets and your Wi-Fi router.',
        evidence: { source: 'unavailable', detail: 'No devices have been added yet.' },
        confidence: 'high',
        action: { label: 'Add this iPhone', steps: [], route: '/devices' },
        controlIds: [],
      });
      return { controls, recommendations };
    }

    for (const d of ws.devices) {
      const applicable = controlsFor(d.kind, d.platform);
      const probe = d.isThisDevice ? ws.deviceProbe : undefined;
      const entity = { type: 'device' as const, id: d.id, label: d.name };
      let unknown = 0;

      for (const c of applicable) {
        const info = deviceControls[c];
        const r = resolveControl(d, c, probe);
        const id = `dev:${d.id}:${c}`;
        if (r.value === 'unknown') {
          unknown++;
          controls.push({ id, category: 'devices', label: info.label, entity: d.name, earned: 0, possible: 0, status: 'unknown', evidence: 'unavailable' });
          continue;
        }
        const pass = r.value === 'yes';
        controls.push({ id, category: 'devices', label: info.label, entity: d.name, earned: pass ? info.weight : 0, possible: info.weight, status: pass ? 'pass' : 'fail', evidence: r.evidence });
        if (!pass) {
          const steps = info.how[d.platform] ?? info.how.default ?? [];
          recommendations.push({
            id: `dev:${d.id}:${c}`,
            kind: 'finding',
            category: 'devices',
            severity: FAIL_SEVERITY[c](d),
            title: TITLES[c](d.name),
            summary: r.evidence === 'verified' ? r.detail : info.why,
            explanation: info.why,
            evidence: { source: r.evidence, detail: r.detail },
            confidence: r.confidence,
            action: { label: 'Open device checklist', steps, route: { pathname: '/devices/[id]', params: { id: d.id } } },
            entity,
            controlIds: [id],
          });
        }
      }

      if (probe?.jailbreakSuspected) {
        recommendations.push({
          id: `dev:${d.id}:integrity`,
          kind: 'finding',
          category: 'devices',
          severity: 'medium',
          title: 'Possible jailbreak indicators on this iPhone',
          summary: 'An experimental check found signs this iPhone may be jailbroken.',
          explanation:
            'Jailbreaking disables core iOS protections such as code signing and sandboxing. This check is a heuristic and can be wrong — if you have not jailbroken this iPhone, you can dismiss it.',
          evidence: { source: 'estimated', detail: 'expo-device experimental integrity heuristic.' },
          confidence: 'low',
          action: {
            label: 'Learn more',
            steps: ['If you did not jailbreak this device, back it up and restore iOS via a Mac or PC to remove modifications.'],
            route: { pathname: '/devices/[id]', params: { id: d.id } },
          },
          entity,
          controlIds: [],
        });
      }

      if (unknown > 0) {
        recommendations.push({
          id: `gap:dev:${d.id}`,
          kind: 'gap',
          category: 'devices',
          severity: 'info',
          title: `Finish the checklist for ${d.name}`,
          summary: `${unknown} of ${applicable.length} checks not answered yet.`,
          explanation: 'Unanswered checks are excluded from the score rather than guessed.',
          evidence: { source: 'unavailable', detail: `${unknown} unanswered checks.` },
          confidence: 'high',
          action: { label: 'Open checklist', steps: [], route: { pathname: '/devices/[id]', params: { id: d.id } } },
          entity,
          controlIds: [],
        });
      }
    }
    return { controls, recommendations };
  },
};
