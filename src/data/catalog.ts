import type {
  AccountCategory,
  DeviceControlId,
  DeviceKind,
  DevicePlatform,
  Importance,
  TwoFactorMethod,
} from '@/store/types';

export const accountCategories: Record<AccountCategory, { label: string; icon: string }> = {
  email: { label: 'Email', icon: 'envelope' },
  finance: { label: 'Banking & finance', icon: 'banknote' },
  identity: { label: 'Identity & sign-in', icon: 'person.badge.key' },
  social: { label: 'Social', icon: 'bubble.left.and.bubble.right' },
  work: { label: 'Work', icon: 'briefcase' },
  shopping: { label: 'Shopping', icon: 'bag' },
  cloud: { label: 'Cloud & storage', icon: 'icloud' },
  health: { label: 'Health', icon: 'heart.text.square' },
  gaming: { label: 'Gaming', icon: 'gamecontroller' },
  other: { label: 'Other', icon: 'square.grid.2x2' },
};

export const importanceInfo: Record<Importance, { label: string; detail: string; weight: number }> = {
  critical: {
    label: 'Critical',
    detail: 'Losing it would be severe: primary email, Apple/Google account, bank, password manager.',
    weight: 3,
  },
  high: {
    label: 'High',
    detail: 'Holds money, private messages, documents or can sign you in elsewhere.',
    weight: 2,
  },
  standard: { label: 'Standard', detail: 'Inconvenient to lose, limited personal data.', weight: 1 },
};

export const twoFactorInfo: Record<
  TwoFactorMethod,
  { label: string; short: string; strength: 'strong' | 'good' | 'weak' | 'none' | 'unknown'; detail: string }
> = {
  passkey: {
    label: 'Passkey',
    short: 'Passkey',
    strength: 'strong',
    detail: 'Phishing-resistant. Tied to the real website, so a fake site cannot use it.',
  },
  'security-key': {
    label: 'Hardware security key',
    short: 'Security key',
    strength: 'strong',
    detail: 'Phishing-resistant FIDO key. The strongest option for critical accounts.',
  },
  authenticator: {
    label: 'Authenticator app / push',
    short: 'Authenticator',
    strength: 'good',
    detail: 'Codes generated on your device. Strong against SIM swap; a convincing fake site can still relay a code.',
  },
  sms: {
    label: 'Text message (SMS)',
    short: 'SMS',
    strength: 'weak',
    detail: 'Far better than nothing, but vulnerable to SIM-swap attacks and interception.',
  },
  email: {
    label: 'Email code',
    short: 'Email code',
    strength: 'weak',
    detail: 'Only as secure as your inbox. Acceptable for low-value accounts if your email is well protected.',
  },
  none: { label: 'Not enabled', short: 'Off', strength: 'none', detail: 'A stolen password is enough to sign in.' },
  unknown: { label: 'Not sure', short: 'Unknown', strength: 'unknown', detail: 'Check the account’s security settings.' },
};

export const deviceKinds: Record<DeviceKind, { label: string; icon: string }> = {
  phone: { label: 'Phone', icon: 'iphone' },
  tablet: { label: 'Tablet', icon: 'ipad' },
  laptop: { label: 'Laptop', icon: 'laptopcomputer' },
  desktop: { label: 'Desktop', icon: 'desktopcomputer' },
  watch: { label: 'Watch', icon: 'applewatch' },
  tv: { label: 'TV / streaming', icon: 'appletv' },
  router: { label: 'Wi-Fi router', icon: 'wifi.router' },
  other: { label: 'Other', icon: 'cpu' },
};

export const devicePlatforms: Record<DevicePlatform, string> = {
  ios: 'iOS',
  ipados: 'iPadOS',
  macos: 'macOS',
  windows: 'Windows',
  android: 'Android',
  linux: 'Linux',
  chromeos: 'ChromeOS',
  watchos: 'watchOS',
  other: 'Other',
};

export type DeviceControlInfo = {
  label: string;
  question: string;
  why: string;
  how: Partial<Record<DevicePlatform | 'default', string[]>>;
  weight: number;
};

export const deviceControls: Record<DeviceControlId, DeviceControlInfo> = {
  'os-updated': {
    label: 'Software up to date',
    question: 'Is the latest operating system update installed?',
    why: 'Most real-world attacks use vulnerabilities that already have a fix. Updates close those doors.',
    how: {
      ios: ['Settings › General › Software Update.', 'Install any available update.'],
      ipados: ['Settings › General › Software Update.'],
      macos: ['System Settings › General › Software Update.'],
      windows: ['Settings › Windows Update › Check for updates.'],
      android: ['Settings › System › Software update (wording varies by maker).'],
      default: ['Open the device’s settings and look for "Software update" or "Firmware".'],
    },
    weight: 3,
  },
  'auto-updates': {
    label: 'Automatic updates on',
    question: 'Are automatic updates (including security responses) turned on?',
    why: 'Automatic updates install fixes within days instead of whenever you remember.',
    how: {
      ios: ['Settings › General › Software Update › Automatic Updates.', 'Turn on all options, including Security Responses.'],
      macos: ['System Settings › General › Software Update › ⓘ next to Automatic updates.'],
      windows: ['Settings › Windows Update › Advanced options.'],
      default: ['Find "automatic updates" in the device settings and enable it.'],
    },
    weight: 2,
  },
  'screen-lock': {
    label: 'Screen lock',
    question: 'Does the device require a passcode, password or biometric to unlock?',
    why: 'Without a lock, anyone holding the device can read your email, reset passwords and access saved logins.',
    how: {
      ios: ['Settings › Face ID & Passcode › Turn Passcode On.', 'Use a 6-digit or alphanumeric passcode.'],
      macos: ['System Settings › Lock Screen.', 'Require password immediately after sleep or screen saver.'],
      windows: ['Settings › Accounts › Sign-in options.', 'Set up Windows Hello or a PIN.'],
      android: ['Settings › Security › Screen lock.'],
      default: ['Enable a PIN, password or biometric lock.'],
    },
    weight: 3,
  },
  encryption: {
    label: 'Storage encryption',
    question: 'Is the device’s storage encrypted?',
    why: 'Encryption keeps your files unreadable if the device is lost or stolen, even if the drive is removed.',
    how: {
      ios: ['iPhone encrypts automatically once a passcode is set.'],
      ipados: ['iPad encrypts automatically once a passcode is set.'],
      macos: ['System Settings › Privacy & Security › FileVault › Turn On.'],
      windows: ['Settings › Privacy & security › Device encryption (or BitLocker on Pro editions).'],
      android: ['Modern Android encrypts by default once a screen lock is set.'],
      default: ['Look for "encryption" in the device settings.'],
    },
    weight: 2,
  },
  'find-my': {
    label: 'Find My / remote wipe',
    question: 'Can you locate, lock and erase the device remotely?',
    why: 'If the device is lost or stolen you can lock it, show a message, and erase it before data is accessed.',
    how: {
      ios: ['Settings › [your name] › Find My › Find My iPhone.', 'Turn on "Send Last Location".'],
      macos: ['System Settings › [your name] › iCloud › Find My Mac.'],
      windows: ['Settings › Privacy & security › Find my device.'],
      android: ['Settings › Security › Find My Device.'],
      default: ['Enable the manufacturer’s device-finding service.'],
    },
    weight: 2,
  },
  backups: {
    label: 'Backups',
    question: 'Is the device backed up automatically?',
    why: 'Backups turn loss, theft or ransomware from a disaster into an inconvenience.',
    how: {
      ios: ['Settings › [your name] › iCloud › iCloud Backup › Back Up This iPhone.'],
      macos: ['System Settings › General › Time Machine.'],
      windows: ['Settings › Accounts › Windows backup.'],
      default: ['Enable the platform’s automatic backup.'],
    },
    weight: 1,
  },
  firewall: {
    label: 'Firewall',
    question: 'Is the built-in firewall turned on?',
    why: 'A firewall blocks unsolicited incoming connections, which matters most on public Wi-Fi.',
    how: {
      macos: ['System Settings › Network › Firewall.'],
      windows: ['Windows Security › Firewall & network protection.'],
      default: ['Enable the operating system firewall.'],
    },
    weight: 1,
  },
  'router-admin-password': {
    label: 'Admin password changed',
    question: 'Has the router’s admin password been changed from the default?',
    why: 'Default router passwords are published online. Anyone on your network could change your settings or DNS.',
    how: { default: ['Open the router’s app or admin page.', 'Set a unique admin password.'] },
    weight: 3,
  },
  'router-firmware': {
    label: 'Firmware updated',
    question: 'Is the router firmware current (or set to auto-update)?',
    why: 'Routers are actively targeted by botnets that exploit known, already-patched flaws.',
    how: { default: ['Check the router app for firmware updates.', 'Enable automatic updates if available.'] },
    weight: 3,
  },
  'router-wpa3': {
    label: 'Strong Wi-Fi encryption',
    question: 'Is Wi-Fi using WPA2/WPA3 with a long, unique password?',
    why: 'Weak or outdated Wi-Fi security lets nearby people join your network.',
    how: { default: ['Choose WPA3 (or WPA2/WPA3 mixed) in Wi-Fi settings.', 'Use a password of at least 14 characters.'] },
    weight: 1,
  },
};

/** Which controls apply to which device. */
export function controlsFor(kind: DeviceKind, platform: DevicePlatform): DeviceControlId[] {
  if (kind === 'router') return ['router-admin-password', 'router-firmware', 'router-wpa3'];
  if (kind === 'tv' || kind === 'other') return ['os-updated', 'auto-updates'];
  if (kind === 'watch') return ['os-updated', 'auto-updates', 'screen-lock', 'find-my'];
  const base: DeviceControlId[] = ['os-updated', 'auto-updates', 'screen-lock', 'encryption', 'find-my', 'backups'];
  if (kind === 'laptop' || kind === 'desktop') {
    if (kind === 'desktop') base.splice(base.indexOf('find-my'), 1);
    if (platform !== 'chromeos') base.push('firewall');
  }
  return base;
}
