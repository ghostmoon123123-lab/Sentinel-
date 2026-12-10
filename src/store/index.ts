import { create } from 'zustand';

import { addDays, nowIso } from '@/lib/dates';
import { newId } from '@/lib/ids';
import { log } from '@/lib/logger';
import { cleanText, normalizeEmail } from '@/lib/validation';

import { buildDemoWorkspace } from './demo';
import { defaultPreferences, defaultProfile, emptyWorkspace } from './defaults';
import { destroyVault, flushVault, loadVault, saveVault } from './secure-storage';
import type {
  Account,
  ActivityEvent,
  ActivityKind,
  BreachRecord,
  ChecklistId,
  ControlAnswer,
  Device,
  DeviceControlId,
  DeviceProbe,
  EmailMonitor,
  PlanItem,
  Preferences,
  Profile,
  RecommendationOverride,
  ScoreSnapshot,
  Tri,
  TwoFactorPlanEntry,
  WorkspaceData,
  WorkspaceId,
} from './types';

export * from './types';

const SCHEMA_VERSION = 1;
const MAX_ACTIVITY = 300;
const MAX_HISTORY = 400;

type Persisted = {
  schema: number;
  workspace: WorkspaceId;
  profile: Profile;
  preferences: Preferences;
  data: Record<WorkspaceId, WorkspaceData>;
};

export type AccountInput = Omit<Account, 'id' | 'createdAt' | 'updatedAt'> & { id?: string };
export type DeviceInput = Omit<Device, 'id' | 'createdAt' | 'updatedAt' | 'controls'> & {
  id?: string;
  controls?: Device['controls'];
};

type State = Persisted & {
  hydrated: boolean;
  vaultError: boolean;
  /** True while the app lock screen should be shown. */
  locked: boolean;
};

type Actions = {
  hydrate(): Promise<void>;
  setLocked(locked: boolean): void;
  completeOnboarding(patch: Partial<Profile>): void;
  updateProfile(patch: Partial<Profile>): void;
  setPreferences(patch: Partial<Preferences>): void;
  setNotificationPrefs(patch: Partial<Preferences['notifications']>): void;

  enterDemo(): void;
  exitDemo(): void;

  upsertAccount(input: AccountInput): string;
  deleteAccount(id: string): void;
  markAccountReviewed(id: string): void;

  upsertDevice(input: DeviceInput): string;
  deleteDevice(id: string): void;
  setDeviceControl(deviceId: string, control: DeviceControlId, value: Tri): void;
  setDeviceProbe(probe: DeviceProbe): void;

  addEmail(email: string, label?: string): string | null;
  removeEmail(id: string): void;
  setEmailResult(
    id: string,
    result: { breaches: BreachRecord[] | null; source: EmailMonitor['lastSource'] } | { error: string },
  ): void;
  setBreachAddressed(emailId: string, breachName: string, addressed: boolean): void;

  setChecklistAnswer(list: ChecklistId, itemId: string, value: 'yes' | 'no' | 'na' | null): void;
  setOverride(recommendationId: string, override: RecommendationOverride | null): void;

  completeLesson(lessonId: string, title: string): void;
  recordScenario(scenarioId: string, title: string, correct: number, total: number): void;

  addPlanItem(title: string, recommendationId?: string, due?: string): void;
  togglePlanItem(id: string): void;
  removePlanItem(id: string): void;
  upsertTwoFactorPlan(entry: TwoFactorPlanEntry): void;
  removeTwoFactorPlan(accountId: string): void;

  recordSnapshot(snapshot: ScoreSnapshot, replaceLast: boolean): void;
  logActivity(kind: ActivityKind, title: string, detail?: string): void;

  wipeAll(): Promise<void>;
  resetCorruptedVault(): Promise<void>;
  exportJson(): string;
};

export type SentinelStore = State & Actions;

function initialState(): State {
  return {
    schema: SCHEMA_VERSION,
    workspace: 'personal',
    profile: defaultProfile(),
    preferences: defaultPreferences(),
    data: { personal: emptyWorkspace(), demo: emptyWorkspace() },
    hydrated: false,
    vaultError: false,
    locked: false,
  };
}

/** Defensive migration: merge persisted data over defaults so new fields always exist. */
function migrate(raw: unknown): Persisted | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<Persisted>;
  const base = initialState();
  const mergeWs = (ws?: Partial<WorkspaceData>): WorkspaceData => {
    const empty = emptyWorkspace();
    return {
      ...empty,
      ...ws,
      checklists: { ...empty.checklists, ...(ws?.checklists ?? {}) },
      learn: { ...empty.learn, ...(ws?.learn ?? {}) },
    } as WorkspaceData;
  };
  return {
    schema: SCHEMA_VERSION,
    workspace: p.workspace === 'demo' ? 'demo' : 'personal',
    profile: { ...base.profile, ...p.profile },
    preferences: {
      ...base.preferences,
      ...p.preferences,
      notifications: { ...base.preferences.notifications, ...p.preferences?.notifications },
    },
    data: { personal: mergeWs(p.data?.personal), demo: mergeWs(p.data?.demo) },
  };
}

function persistable(s: State): Persisted {
  return {
    schema: s.schema,
    workspace: s.workspace,
    profile: s.profile,
    preferences: s.preferences,
    data: s.data,
  };
}

export const useSentinel = create<SentinelStore>()((set, get) => {
  /** Apply a mutation to the active workspace. */
  const mutate = (fn: (ws: WorkspaceData) => WorkspaceData) =>
    set((s) => ({ data: { ...s.data, [s.workspace]: fn(s.data[s.workspace]) } }));

  const activity = (ws: WorkspaceData, kind: ActivityKind, title: string, detail?: string): WorkspaceData => {
    const event: ActivityEvent = { id: newId('evt'), at: nowIso(), kind, title, detail };
    return { ...ws, activity: [event, ...ws.activity].slice(0, MAX_ACTIVITY) };
  };

  return {
    ...initialState(),

    async hydrate() {
      try {
        const json = await loadVault();
        const parsed = json ? migrate(JSON.parse(json)) : null;
        set({ ...(parsed ?? {}), hydrated: true, vaultError: false });
      } catch (error) {
        log.warn('store.hydrate-failed', error);
        set({ hydrated: true, vaultError: true });
      }
      const s = get();
      if (s.preferences.appLock && s.profile.onboardedAt) set({ locked: true });
    },

    setLocked(locked) {
      set({ locked });
    },

    completeOnboarding(patch) {
      set((s) => ({ profile: { ...s.profile, ...patch, onboardedAt: nowIso() } }));
      mutate((ws) => activity(ws, 'system', 'Set up SENTINEL'));
    },

    updateProfile(patch) {
      set((s) => ({ profile: { ...s.profile, ...patch } }));
    },

    setPreferences(patch) {
      set((s) => ({ preferences: { ...s.preferences, ...patch } }));
    },

    setNotificationPrefs(patch) {
      set((s) => ({
        preferences: { ...s.preferences, notifications: { ...s.preferences.notifications, ...patch } },
      }));
    },

    enterDemo() {
      set((s) => ({ workspace: 'demo', data: { ...s.data, demo: buildDemoWorkspace() } }));
    },

    exitDemo() {
      set((s) => ({ workspace: 'personal', data: { ...s.data, demo: emptyWorkspace() } }));
    },

    upsertAccount(input) {
      const now = nowIso();
      const id = input.id ?? newId('acct');
      mutate((ws) => {
        const existing = ws.accounts.find((a) => a.id === id);
        const clean: Account = {
          ...input,
          id,
          service: cleanText(input.service, 80).trim(),
          login: input.login ? cleanText(input.login, 254).trim() : undefined,
          notes: input.notes ? cleanText(input.notes, 2000) : undefined,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        };
        const accounts = existing
          ? ws.accounts.map((a) => (a.id === id ? clean : a))
          : [...ws.accounts, clean];
        let next = { ...ws, accounts };
        if (!existing) next = activity(next, 'account', `Added ${clean.service}`);
        else {
          const changes: string[] = [];
          if (existing.twoFactor !== clean.twoFactor) changes.push(`two-step verification: ${clean.twoFactor}`);
          if (existing.passwordManager !== clean.passwordManager) changes.push(`password manager: ${clean.passwordManager}`);
          if (existing.recovery !== clean.recovery) changes.push(`recovery options: ${clean.recovery}`);
          if (existing.importance !== clean.importance) changes.push(`importance: ${clean.importance}`);
          if (changes.length)
            next = activity(next, 'account', `Updated ${clean.service}`, changes.join(' · '));
        }
        return next;
      });
      return id;
    },

    deleteAccount(id) {
      mutate((ws) => {
        const acct = ws.accounts.find((a) => a.id === id);
        const next = {
          ...ws,
          accounts: ws.accounts.filter((a) => a.id !== id),
          twoFactorPlan: ws.twoFactorPlan.filter((p) => p.accountId !== id),
        };
        return acct ? activity(next, 'account', `Removed ${acct.service}`) : next;
      });
    },

    markAccountReviewed(id) {
      const now = nowIso();
      mutate((ws) => {
        const acct = ws.accounts.find((a) => a.id === id);
        if (!acct) return ws;
        return activity(
          { ...ws, accounts: ws.accounts.map((a) => (a.id === id ? { ...a, lastReviewedAt: now, updatedAt: now } : a)) },
          'account',
          `Reviewed ${acct.service}`,
        );
      });
    },

    upsertDevice(input) {
      const now = nowIso();
      const id = input.id ?? newId('dev');
      mutate((ws) => {
        const existing = ws.devices.find((d) => d.id === id);
        const clean: Device = {
          ...input,
          id,
          name: cleanText(input.name, 80).trim(),
          osVersion: input.osVersion ? cleanText(input.osVersion, 40).trim() : undefined,
          model: input.model ? cleanText(input.model, 80).trim() : undefined,
          notes: input.notes ? cleanText(input.notes, 2000) : undefined,
          controls: input.controls ?? existing?.controls ?? {},
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        };
        const devices = existing ? ws.devices.map((d) => (d.id === id ? clean : d)) : [...ws.devices, clean];
        const next = { ...ws, devices };
        return existing ? next : activity(next, 'device', `Added ${clean.name}`);
      });
      return id;
    },

    deleteDevice(id) {
      mutate((ws) => {
        const dev = ws.devices.find((d) => d.id === id);
        const next = { ...ws, devices: ws.devices.filter((d) => d.id !== id) };
        return dev ? activity(next, 'device', `Removed ${dev.name}`) : next;
      });
    },

    setDeviceControl(deviceId, control, value) {
      const answer: ControlAnswer = { value, answeredAt: nowIso() };
      mutate((ws) => {
        const dev = ws.devices.find((d) => d.id === deviceId);
        if (!dev || dev.controls[control]?.value === value) return ws;
        const devices = ws.devices.map((d) =>
          d.id === deviceId ? { ...d, controls: { ...d.controls, [control]: answer }, updatedAt: answer.answeredAt } : d,
        );
        return { ...ws, devices };
      });
    },

    setDeviceProbe(probe) {
      mutate((ws) => ({ ...ws, deviceProbe: probe }));
    },

    addEmail(raw, label) {
      const email = normalizeEmail(raw);
      const ws = get().data[get().workspace];
      if (ws.emails.some((e) => e.email === email)) return ws.emails.find((e) => e.email === email)!.id;
      const id = newId('mail');
      const monitor: EmailMonitor = {
        id,
        email,
        label: label ? cleanText(label, 40) : undefined,
        addressed: {},
        createdAt: nowIso(),
      };
      mutate((w) => activity({ ...w, emails: [...w.emails, monitor] }, 'exposure', 'Added an email to monitor'));
      return id;
    },

    removeEmail(id) {
      mutate((ws) => activity({ ...ws, emails: ws.emails.filter((e) => e.id !== id) }, 'exposure', 'Removed a monitored email'));
    },

    setEmailResult(id, result) {
      const now = nowIso();
      mutate((ws) => {
        const target = ws.emails.find((e) => e.id === id);
        if (!target) return ws;
        if ('error' in result) {
          return { ...ws, emails: ws.emails.map((e) => (e.id === id ? { ...e, lastError: result.error } : e)) };
        }
        const updated: EmailMonitor = {
          ...target,
          breaches: result.breaches,
          lastSource: result.source,
          lastCheckedAt: now,
          lastError: undefined,
        };
        const count = result.breaches?.length ?? 0;
        return activity(
          { ...ws, emails: ws.emails.map((e) => (e.id === id ? updated : e)) },
          'exposure',
          'Ran a breach check',
          count ? `${count} known breach${count === 1 ? '' : 'es'} reported` : 'No known breaches reported by the provider',
        );
      });
    },

    setBreachAddressed(emailId, breachName, addressed) {
      mutate((ws) => {
        const emails = ws.emails.map((e) => {
          if (e.id !== emailId) return e;
          const next = { ...e.addressed };
          if (addressed) next[breachName] = nowIso();
          else delete next[breachName];
          return { ...e, addressed: next };
        });
        return addressed
          ? activity({ ...ws, emails }, 'exposure', `Responded to the ${breachName} breach`)
          : { ...ws, emails };
      });
    },

    setChecklistAnswer(list, itemId, value) {
      mutate((ws) => {
        const current = { ...ws.checklists[list] };
        if (value === null) delete current[itemId];
        else current[itemId] = { value, answeredAt: nowIso() };
        return { ...ws, checklists: { ...ws.checklists, [list]: current } };
      });
    },

    setOverride(recommendationId, override) {
      mutate((ws) => {
        const overrides = { ...ws.overrides };
        if (override) overrides[recommendationId] = override;
        else delete overrides[recommendationId];
        return { ...ws, overrides };
      });
    },

    completeLesson(lessonId, title) {
      mutate((ws) => {
        if (ws.learn.completedLessons[lessonId]) return ws;
        return activity(
          { ...ws, learn: { ...ws.learn, completedLessons: { ...ws.learn.completedLessons, [lessonId]: nowIso() } } },
          'learn',
          `Completed lesson: ${title}`,
        );
      });
    },

    recordScenario(scenarioId, title, correct, total) {
      mutate((ws) =>
        activity(
          {
            ...ws,
            learn: {
              ...ws.learn,
              scenarioResults: {
                ...ws.learn.scenarioResults,
                [scenarioId]: { correct, total, completedAt: nowIso() },
              },
            },
          },
          'learn',
          `Practised: ${title}`,
          `${correct} of ${total} correct`,
        ),
      );
    },

    addPlanItem(title, recommendationId, due) {
      const item: PlanItem = {
        id: newId('plan'),
        title: cleanText(title, 160).trim(),
        recommendationId,
        due: due ?? addDays(nowIso(), 7),
        createdAt: nowIso(),
      };
      if (!item.title) return;
      mutate((ws) => ({ ...ws, plan: [...ws.plan, item] }));
    },

    togglePlanItem(id) {
      mutate((ws) => {
        const item = ws.plan.find((p) => p.id === id);
        if (!item) return ws;
        const done = !item.doneAt;
        const plan = ws.plan.map((p) => (p.id === id ? { ...p, doneAt: done ? nowIso() : undefined } : p));
        return done ? activity({ ...ws, plan }, 'system', `Completed: ${item.title}`) : { ...ws, plan };
      });
    },

    removePlanItem(id) {
      mutate((ws) => ({ ...ws, plan: ws.plan.filter((p) => p.id !== id) }));
    },

    upsertTwoFactorPlan(entry) {
      mutate((ws) => ({
        ...ws,
        twoFactorPlan: [...ws.twoFactorPlan.filter((p) => p.accountId !== entry.accountId), entry],
      }));
    },

    removeTwoFactorPlan(accountId) {
      mutate((ws) => ({ ...ws, twoFactorPlan: ws.twoFactorPlan.filter((p) => p.accountId !== accountId) }));
    },

    recordSnapshot(snapshot, replaceLast) {
      mutate((ws) => {
        const history = replaceLast && ws.history.length ? [...ws.history.slice(0, -1), snapshot] : [...ws.history, snapshot];
        return { ...ws, history: history.slice(-MAX_HISTORY) };
      });
    },

    logActivity(kind, title, detail) {
      mutate((ws) => activity(ws, kind, title, detail));
    },

    async wipeAll() {
      await destroyVault();
      set({ ...initialState(), hydrated: true });
    },

    async resetCorruptedVault() {
      await destroyVault();
      set({ ...initialState(), hydrated: true, vaultError: false });
    },

    exportJson() {
      const s = get();
      return JSON.stringify(
        {
          exportedAt: nowIso(),
          app: 'SENTINEL',
          profile: s.profile,
          preferences: s.preferences,
          data: s.data.personal,
        },
        null,
        2,
      );
    },
  };
});

/* Persist every change once hydration has completed (never before, so an
 * early render cannot overwrite the vault with empty defaults). */
let lastSerialized = '';
useSentinel.subscribe((state) => {
  if (!state.hydrated || state.vaultError) return;
  const json = JSON.stringify(persistable(state));
  if (json === lastSerialized) return;
  lastSerialized = json;
  saveVault(json);
});

export { flushVault };

/** The active workspace (personal or demo). */
export function useWorkspace(): WorkspaceData {
  return useSentinel((s) => s.data[s.workspace]);
}

export function useIsDemo(): boolean {
  return useSentinel((s) => s.workspace === 'demo');
}
