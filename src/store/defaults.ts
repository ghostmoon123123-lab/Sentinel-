import { nowIso } from '@/lib/dates';

import type { Preferences, Profile, WorkspaceData } from './types';

export function emptyWorkspace(): WorkspaceData {
  return {
    accounts: [],
    devices: [],
    emails: [],
    checklists: { privacy: {}, footprint: {}, incident: {}, 'email-security': {} },
    overrides: {},
    activity: [],
    history: [],
    plan: [],
    twoFactorPlan: [],
    learn: { completedLessons: {}, scenarioResults: {} },
  };
}

export function defaultProfile(): Profile {
  return { experience: 'new', createdAt: nowIso() };
}

export function defaultPreferences(): Preferences {
  return {
    theme: 'system',
    haptics: true,
    appLock: false,
    privacyShield: true,
    assistantShareContext: false,
    breachLookupConsent: false,
    notifications: { enabled: false, monthlyReview: true, breachRecheck: true },
  };
}
