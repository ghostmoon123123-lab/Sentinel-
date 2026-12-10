/**
 * SENTINEL data model.
 *
 * Everything the user enters lives in a "workspace". There are two: the
 * user's own (`personal`) and a clearly-labelled demonstration workspace
 * (`demo`) that is seeded with sample data. The two never mix, so sample data
 * can never leak into the user's real assessment.
 */

export type Tri = 'yes' | 'no' | 'unknown';

export type Importance = 'critical' | 'high' | 'standard';

export type AccountCategory =
  | 'email'
  | 'finance'
  | 'identity'
  | 'social'
  | 'work'
  | 'shopping'
  | 'cloud'
  | 'health'
  | 'gaming'
  | 'other';

/** Strongest second factor the user has enabled on the account. */
export type TwoFactorMethod =
  | 'passkey' // phishing-resistant, replaces the password
  | 'security-key' // FIDO2 / U2F hardware key
  | 'authenticator' // TOTP app or push approval
  | 'sms' // SMS / voice codes
  | 'email' // code sent to an email inbox
  | 'none'
  | 'unknown';

export type Account = {
  id: string;
  service: string;
  category: AccountCategory;
  /** Login email or username. Optional; never sent anywhere without consent. */
  login?: string;
  importance: Importance;
  twoFactor: TwoFactorMethod;
  /** Is the password unique and stored in a password manager (or replaced by a passkey)? */
  passwordManager: Tri;
  /** Are the recovery email/phone current and backup codes saved? */
  recovery: Tri;
  lastReviewedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

export type DeviceKind = 'phone' | 'tablet' | 'laptop' | 'desktop' | 'watch' | 'tv' | 'router' | 'other';

export type DevicePlatform =
  | 'ios'
  | 'ipados'
  | 'macos'
  | 'windows'
  | 'android'
  | 'linux'
  | 'chromeos'
  | 'watchos'
  | 'other';

/** Checklist controls that apply to a device. Unanswered = not assessed. */
export type DeviceControlId =
  | 'os-updated'
  | 'auto-updates'
  | 'screen-lock'
  | 'encryption'
  | 'find-my'
  | 'backups'
  | 'firewall'
  | 'router-admin-password'
  | 'router-firmware'
  | 'router-wpa3';

export type ControlAnswer = { value: Tri; answeredAt: string };

export type Device = {
  id: string;
  name: string;
  kind: DeviceKind;
  platform: DevicePlatform;
  osVersion?: string;
  model?: string;
  /** True for the iPhone running SENTINEL; enables automatic checks. */
  isThisDevice?: boolean;
  controls: Partial<Record<DeviceControlId, ControlAnswer>>;
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

/** Results of checks SENTINEL ran itself on this device. */
export type DeviceProbe = {
  checkedAt: string;
  /** 0 none, 1 passcode, 2 biometrics (expo-local-authentication SecurityLevel). */
  enrolledLevel?: number;
  biometricKind?: 'face' | 'fingerprint' | 'iris' | 'none';
  osName?: string;
  osVersion?: string;
  modelId?: string;
  modelName?: string;
  /** Experimental heuristic from expo-device. */
  jailbreakSuspected?: boolean;
  /** Latest version Apple publishes for this model, if it could be fetched. */
  latestOsVersion?: string;
  latestOsSource?: 'apple-gdmf' | 'unavailable';
};

export type BreachRecord = {
  name: string;
  domain?: string;
  /** Year or date string as reported by the source. */
  date?: string;
  dataClasses: string[];
  records?: number;
  description?: string;
  verified?: boolean;
  /** Source-reported password exposure risk (plaintext / easy to crack / strong hash / unknown). */
  passwordRisk?: string;
};

export type EmailMonitor = {
  id: string;
  email: string;
  label?: string;
  lastCheckedAt?: string;
  lastSource?: 'xposedornot' | 'hibp' | 'sample';
  /** null = checked and nothing found; undefined = never successfully checked. */
  breaches?: BreachRecord[] | null;
  lastError?: string;
  /** Breach names the user has responded to (changed password, enabled 2FA, etc.). */
  addressed: Record<string, string>;
  createdAt: string;
};

export type ChecklistId = 'privacy' | 'footprint' | 'incident' | 'email-security';

export type ChecklistAnswer = { value: 'yes' | 'no' | 'na'; answeredAt: string };

export type RecommendationStatus = 'dismissed' | 'snoozed';

export type RecommendationOverride = {
  status: RecommendationStatus;
  at: string;
  until?: string;
  reason?: string;
};

export type ActivityKind =
  | 'account'
  | 'device'
  | 'exposure'
  | 'checklist'
  | 'learn'
  | 'score'
  | 'system';

export type ActivityEvent = {
  id: string;
  at: string;
  kind: ActivityKind;
  title: string;
  detail?: string;
};

export type ScoreSnapshot = {
  at: string;
  score: number | null;
  coverage: number;
  categories: Partial<Record<string, number | null>>;
  /** Earned/possible points per control id, used to explain score changes. */
  controls: Record<string, [number, number]>;
};

export type PlanItem = {
  id: string;
  title: string;
  /** Recommendation that created this item, if any. */
  recommendationId?: string;
  due?: string;
  doneAt?: string;
  createdAt: string;
};

export type TwoFactorPlanEntry = {
  accountId: string;
  targetMethod: TwoFactorMethod;
  backupCodesSaved: boolean;
  scheduledFor?: string;
};

export type LearnProgress = {
  completedLessons: Record<string, string>;
  scenarioResults: Record<string, { correct: number; total: number; completedAt: string }>;
};

export type WorkspaceData = {
  accounts: Account[];
  devices: Device[];
  deviceProbe?: DeviceProbe;
  emails: EmailMonitor[];
  checklists: Record<ChecklistId, Record<string, ChecklistAnswer>>;
  overrides: Record<string, RecommendationOverride>;
  activity: ActivityEvent[];
  history: ScoreSnapshot[];
  plan: PlanItem[];
  twoFactorPlan: TwoFactorPlanEntry[];
  learn: LearnProgress;
};

export type Experience = 'new' | 'comfortable' | 'advanced';

export type Profile = {
  name?: string;
  experience: Experience;
  createdAt: string;
  onboardedAt?: string;
};

export type Preferences = {
  theme: 'system' | 'light' | 'dark';
  haptics: boolean;
  appLock: boolean;
  /** Hide app contents in the app switcher. */
  privacyShield: boolean;
  /** User consent to send a minimised security summary to the AI assistant. */
  assistantShareContext: boolean;
  /** User consent to send email addresses to breach intelligence providers. */
  breachLookupConsent: boolean;
  notifications: {
    enabled: boolean;
    monthlyReview: boolean;
    breachRecheck: boolean;
  };
};

export type WorkspaceId = 'personal' | 'demo';
