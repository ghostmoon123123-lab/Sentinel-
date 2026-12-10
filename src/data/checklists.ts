import type { ChecklistId } from '@/store/types';

export type ChecklistItem = {
  id: string;
  title: string;
  /** Why it matters, in plain language. */
  why: string;
  /** Concrete steps. */
  how: string[];
  /** Scoring weight (1–3). */
  weight: 1 | 2 | 3;
  /** Severity of the recommendation raised if the answer is "no". */
  severity: 'high' | 'medium' | 'low';
  /** Optional deep link the user can open (Settings, opt-out pages…). */
  link?: { label: string; url: string };
};

export type Checklist = {
  id: ChecklistId;
  title: string;
  subtitle: string;
  icon: string;
  items: ChecklistItem[];
};

export const checklists: Record<ChecklistId, Checklist> = {
  privacy: {
    id: 'privacy',
    title: 'Privacy settings audit',
    subtitle: 'iPhone and account settings that limit what is collected about you.',
    icon: 'hand',
    items: [
      {
        id: 'app-tracking',
        title: 'Apps cannot ask to track you',
        why: 'Turning off "Allow Apps to Request to Track" stops apps from linking your activity with other companies’ apps and websites for advertising.',
        how: ['Open Settings › Privacy & Security › Tracking.', 'Turn off "Allow Apps to Request to Track".'],
        weight: 2,
        severity: 'low',
      },
      {
        id: 'location-review',
        title: 'Location access reviewed',
        why: 'Precise location reveals where you live, work and travel. Most apps only need it "While Using" — or not at all.',
        how: [
          'Open Settings › Privacy & Security › Location Services.',
          'For each app, choose "Never" or "While Using the App".',
          'Turn off "Precise Location" for apps that only need your city.',
        ],
        weight: 2,
        severity: 'low',
      },
      {
        id: 'safety-check',
        title: 'Safety Check run in the last 6 months',
        why: 'Safety Check shows who and which apps you share data with, and lets you revoke access in one place.',
        how: ['Open Settings › Privacy & Security › Safety Check.', 'Choose "Manage Sharing & Access" and review each step.'],
        weight: 2,
        severity: 'medium',
      },
      {
        id: 'fraud-warning',
        title: 'Safari fraudulent website warning is on',
        why: 'Safari can warn you before opening sites known for phishing, using Google or Tencent Safe Browsing lists.',
        how: ['Open Settings › Apps › Safari.', 'Turn on "Fraudulent Website Warning".'],
        weight: 2,
        severity: 'medium',
      },
      {
        id: 'mail-privacy',
        title: 'Mail Privacy Protection is on',
        why: 'Hides your IP address and stops senders from learning when you open their emails.',
        how: ['Open Settings › Apps › Mail › Privacy Protection.', 'Turn on "Protect Mail Activity".'],
        weight: 1,
        severity: 'low',
      },
      {
        id: 'adp',
        title: 'iCloud Advanced Data Protection considered',
        why: 'With Advanced Data Protection, most iCloud data (backups, Photos, Notes) is end-to-end encrypted, so not even Apple can read it. You become responsible for your recovery key or contact.',
        how: [
          'Set up a recovery contact or recovery key first.',
          'Open Settings › [your name] › iCloud › Advanced Data Protection.',
          'Answer "Not applicable" if you decided against it after weighing recovery risk.',
        ],
        weight: 1,
        severity: 'low',
      },
      {
        id: 'lock-screen',
        title: 'Sensitive content hidden on the lock screen',
        why: 'Notification previews can reveal one-time codes and private messages to anyone holding your phone.',
        how: ['Open Settings › Notifications › Show Previews.', 'Choose "When Unlocked".'],
        weight: 2,
        severity: 'medium',
      },
      {
        id: 'stolen-device',
        title: 'Stolen Device Protection is on',
        why: 'Requires Face ID or Touch ID — not just the passcode — for sensitive changes when away from familiar locations, defeating thieves who watched you type your passcode.',
        how: ['Open Settings › Face ID & Passcode.', 'Turn on "Stolen Device Protection".'],
        weight: 3,
        severity: 'medium',
      },
    ],
  },

  footprint: {
    id: 'footprint',
    title: 'Digital footprint reduction',
    subtitle: 'Reduce what strangers can learn about you from public sources.',
    icon: 'eye',
    items: [
      {
        id: 'search-yourself',
        title: 'Searched your own name and email',
        why: 'Seeing what a stranger can find is the first step. Search your full name with your city, your email address and your phone number.',
        how: [
          'Search your name in quotes with your city, then with your employer.',
          'Search your email address and phone number in quotes.',
          'Note any pages showing your home address or phone number.',
        ],
        weight: 1,
        severity: 'low',
      },
      {
        id: 'results-about-you',
        title: 'Requested removal of personal contact info from Google results',
        why: 'Google’s "Results about you" tool lets you request removal of search results that show your phone, email or home address.',
        how: ['Visit the "Results about you" page in your Google account.', 'Submit removal requests for results with your contact details.'],
        weight: 2,
        severity: 'low',
        link: { label: 'Open Results about you', url: 'https://myactivity.google.com/results-about-you' },
      },
      {
        id: 'people-search',
        title: 'Opted out of major people-search sites',
        why: 'Data brokers publish profiles with addresses, relatives and phone numbers that fuel scams and stalking. Most offer free opt-out forms.',
        how: [
          'Search your name on large people-search sites.',
          'Use each site’s opt-out page (search "[site name] opt out").',
          'Re-check every few months — listings often reappear.',
        ],
        weight: 2,
        severity: 'low',
      },
      {
        id: 'social-privacy',
        title: 'Social profiles limited to people you know',
        why: 'Public posts, friend lists and check-ins are used to craft convincing phishing and to answer security questions.',
        how: [
          'Set past and future posts to friends-only.',
          'Hide your friend list, birthday and phone number.',
          'Remove your phone number from "find me" settings.',
        ],
        weight: 2,
        severity: 'low',
      },
      {
        id: 'email-aliases',
        title: 'Using email aliases for sign-ups',
        why: 'Unique aliases (e.g. Hide My Email) mean a breach at one shop cannot be linked to your main inbox, and spam can be shut off per site.',
        how: ['On iPhone: Settings › [your name] › iCloud › Hide My Email.', 'Use a new alias for each new shopping or newsletter account.'],
        weight: 1,
        severity: 'low',
      },
      {
        id: 'old-accounts',
        title: 'Deleted accounts you no longer use',
        why: 'Abandoned accounts still hold your data and often have old, reused passwords — a breach waiting to happen.',
        how: [
          'Search your inbox for "welcome" or "verify your email" to find forgotten accounts.',
          'Delete accounts you no longer need via each service’s settings.',
        ],
        weight: 2,
        severity: 'low',
      },
    ],
  },

  incident: {
    id: 'incident',
    title: 'Incident preparation',
    subtitle: 'Decisions made calmly now make a bad day far shorter.',
    icon: 'cross.case',
    items: [
      {
        id: 'backup-codes',
        title: 'Backup codes for key accounts stored safely',
        why: 'If you lose your phone, backup codes are often the only way back into accounts protected by two-step verification.',
        how: ['Generate backup codes for your email, Apple ID and bank.', 'Store them in your password manager or printed in a safe place.'],
        weight: 3,
        severity: 'medium',
      },
      {
        id: 'recovery-contact',
        title: 'Apple Account recovery contact or key set up',
        why: 'A recovery contact can help you regain access to your Apple Account if you forget your password or lose your devices.',
        how: ['Open Settings › [your name] › Sign-In & Security › Account Recovery.', 'Add a trusted person as a recovery contact.'],
        weight: 2,
        severity: 'medium',
      },
      {
        id: 'credit-freeze',
        title: 'Know how to freeze your credit',
        why: 'A credit freeze stops criminals opening new credit in your name. In the US it is free with each bureau; elsewhere, check your national credit agencies.',
        how: [
          'Find the freeze pages of your country’s credit bureaus.',
          'Consider freezing now — you can lift it temporarily when you apply for credit.',
        ],
        weight: 2,
        severity: 'low',
      },
      {
        id: 'carrier-pin',
        title: 'Mobile carrier account PIN / port-out lock set',
        why: 'SIM-swap attackers convince your carrier to move your number to their SIM, then intercept SMS codes. A carrier PIN or port-out lock blocks this.',
        how: ['Log in to your carrier account or call them.', 'Enable a number transfer PIN / port-out protection.'],
        weight: 3,
        severity: 'medium',
      },
      {
        id: 'contacts-list',
        title: 'Emergency contact list prepared',
        why: 'Your bank’s fraud line and your carrier’s support number should be reachable even if your phone is gone.',
        how: ['Write down your bank fraud number, carrier support and a trusted person’s number.', 'Keep a copy somewhere other than your phone.'],
        weight: 1,
        severity: 'low',
      },
      {
        id: 'offline-backup',
        title: 'Important files have a second backup',
        why: 'Ransomware or account lockout can take your primary copy. A second, separate backup keeps photos and documents safe.',
        how: ['Keep an extra copy of important files on an external drive or a second cloud service.', 'Test restoring one file.'],
        weight: 2,
        severity: 'low',
      },
    ],
  },

  'email-security': {
    id: 'email-security',
    title: 'Email security checklist',
    subtitle: 'Your inbox resets every other password. Lock it down first.',
    icon: 'envelope.badge.shield.half.filled',
    items: [
      {
        id: 'strong-2fa',
        title: 'Primary email uses an authenticator, security key or passkey',
        why: 'Whoever controls your email can reset almost every other account. SMS codes can be intercepted via SIM swap.',
        how: ['Open your email provider’s security settings.', 'Add a passkey or authenticator app; remove SMS if you can.'],
        weight: 3,
        severity: 'high',
      },
      {
        id: 'forwarding',
        title: 'No unknown forwarding rules or filters',
        why: 'Attackers who briefly access an inbox often add a hidden rule that forwards your mail to them long after you change the password.',
        how: ['Check your email settings for "Forwarding" and "Filters/Rules".', 'Delete anything you did not create.'],
        weight: 3,
        severity: 'high',
      },
      {
        id: 'sessions',
        title: 'Signed-in devices and sessions reviewed',
        why: 'Old sessions on lost or sold devices may still have access to your mail.',
        how: ['Open the "Devices" or "Recent activity" page of your email account.', 'Sign out anything you do not recognise.'],
        weight: 2,
        severity: 'medium',
      },
      {
        id: 'third-party-apps',
        title: 'Connected third-party apps reviewed',
        why: 'Apps granted access to your mailbox can read it indefinitely. Remove those you no longer use.',
        how: ['Find "Third-party apps" or "Connected apps" in your account security page.', 'Remove access you no longer need.'],
        weight: 2,
        severity: 'medium',
      },
      {
        id: 'recovery-current',
        title: 'Recovery phone and email are current',
        why: 'Outdated recovery details can lock you out — or let whoever now owns that old number in.',
        how: ['Check recovery phone and email in your account security page.', 'Remove numbers and addresses you no longer control.'],
        weight: 2,
        severity: 'medium',
      },
      {
        id: 'unique-password',
        title: 'Email password is unique and long',
        why: 'If your email password is used anywhere else, a breach at that other site hands attackers the key to everything.',
        how: ['Generate a new random password or passphrase in your password manager.', 'Use it only for your email.'],
        weight: 3,
        severity: 'high',
      },
    ],
  },
};

export const checklistOrder: ChecklistId[] = ['email-security', 'privacy', 'incident', 'footprint'];
