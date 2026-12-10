import type { IconName } from '@/components/ui/icon';

/**
 * Learning content. Everything here is written for SENTINEL and uses
 * fictional organisations (Northwind Bank, Parcelway, Contoso…) so no real
 * brand is imitated. Lessons never affect the security score — only real
 * changes to accounts and devices do.
 */

export type QuizQuestion = {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
};

export type LessonSection = {
  heading: string;
  body: string;
  bullets?: string[];
};

export type Lesson = {
  id: string;
  title: string;
  icon: IconName;
  minutes: number;
  summary: string;
  sections: LessonSection[];
  keyPoints: string[];
  quiz: QuizQuestion[];
  related?: { label: string; route: string }[];
};

export const lessons: Lesson[] = [
  {
    id: 'phishing',
    title: 'Recognising phishing',
    icon: 'message.alert',
    minutes: 4,
    summary: 'How fake emails, texts and sites try to get your password, code or money — and the habits that defeat them.',
    sections: [
      {
        heading: 'What phishing is',
        body: 'Phishing is a message that pretends to come from someone you trust so that you hand over something valuable: a password, a one-time code, card details, or a payment. It arrives as email, text (smishing), phone call (vishing), social-media DM or even a QR code.',
      },
      {
        heading: 'The pressure pattern',
        body: 'Almost every phishing message combines three ingredients. Learn to feel them rather than memorise templates.',
        bullets: [
          'Urgency — "within 24 hours", "account will be closed", "final notice".',
          'Authority or familiarity — a bank, delivery firm, your boss, the tax office.',
          'An easy action — tap this link, scan this code, read me the code we sent.',
        ],
      },
      {
        heading: 'Check the destination, not the decoration',
        body: 'Logos, signatures and friendly language are free to copy. What is hard to fake is the real domain. Long-press a link to preview it, and read the part right before the first single slash: in "https://northwindbank.com.verify-login.help/", the real domain is verify-login.help, not Northwind Bank.',
      },
      {
        heading: 'The safest habit',
        body: 'When a message asks you to act, do not use anything inside the message. Open the app you already have, type the address yourself, or call the number on the back of your card. If the request was real, it will be waiting for you there.',
      },
    ],
    keyPoints: [
      'Urgency + authority + an easy action = slow down.',
      'Read the real domain right before the first single "/".',
      'Go to the service directly instead of following the message.',
      'No real company asks you to read back a login code.',
    ],
    quiz: [
      {
        question: 'Which part of this address is the real website? https://login.northwindbank.com.secure-check.io/account',
        options: ['northwindbank.com', 'secure-check.io', 'login.northwindbank.com'],
        answer: 1,
        explanation: 'Domains are read right-to-left from the first single slash. Everything before "secure-check.io" is just a sub-label its owner chose.',
      },
      {
        question: 'Your “bank” texts that a payment was blocked and asks you to tap a link. What is the safest response?',
        options: ['Tap the link but check for the padlock', 'Reply STOP', 'Open your banking app or call the number on your card'],
        answer: 2,
        explanation: 'Padlocks only mean the connection is encrypted — phishing sites have them too. Going directly to the bank bypasses the message entirely.',
      },
      {
        question: 'Someone calls from “support” and asks for the 6-digit code that was just texted to you. What does this mean?',
        options: ['They are verifying your identity', 'They are trying to log in as you', 'It is a routine security check'],
        answer: 1,
        explanation: 'That code is the key to your account. A service never needs you to read it back; whoever asks is usually signing in as you right now.',
      },
    ],
    related: [{ label: 'Analyse a suspicious message', route: '/tools/phishing' }],
  },
  {
    id: 'social-engineering',
    title: 'Social engineering',
    icon: 'people',
    minutes: 4,
    summary: 'Attacks that target people rather than computers: pretexting, impersonation and manufactured trust.',
    sections: [
      {
        heading: 'Hacking the human',
        body: 'Social engineering persuades you to bypass security on the attacker’s behalf. It works on smart, careful people because it exploits normal instincts: helpfulness, respect for authority, fear of trouble and curiosity.',
      },
      {
        heading: 'Common pretexts',
        body: 'A pretext is the story that makes an unusual request feel normal.',
        bullets: [
          '“IT support” needs you to install a remote-access app.',
          'A “manager” needs gift cards bought urgently for a client.',
          'A “relative” has a new number and needs money for an emergency.',
          'A “fraud team” wants you to move money to a “safe account”.',
        ],
      },
      {
        heading: 'Verify through a second channel',
        body: 'The defence is a verification habit. If a request involves money, codes, passwords or remote access, confirm it using a channel you already trust — the person’s known number, an in-person check, or the official app. Families can agree a simple code phrase for emergencies.',
      },
    ],
    keyPoints: [
      'Unusual request + emotional pressure = verify separately.',
      'Banks never ask you to move money to a “safe account”.',
      'Never install remote-access apps at a stranger’s request.',
      'A family code phrase defeats “new number” scams.',
    ],
    quiz: [
      {
        question: 'A message from your “CEO” asks you to buy gift cards for a client and send the codes. Best response?',
        options: ['Buy them quickly — it is the CEO', 'Reply asking if it is really them', 'Confirm through a known phone number or in person'],
        answer: 2,
        explanation: 'Replying to the same message reaches the attacker. Verify through a channel you already had before the message arrived.',
      },
      {
        question: 'Why do social engineers create urgency?',
        options: ['To stop you from thinking and verifying', 'Because their systems are time-limited', 'It is required by law'],
        answer: 0,
        explanation: 'Time pressure short-circuits the pause where people would normally notice something is off.',
      },
    ],
  },
  {
    id: 'passwords',
    title: 'Passwords that hold up',
    icon: 'key',
    minutes: 4,
    summary: 'Why reuse is the real danger, what makes a password strong, and how a password manager makes it effortless.',
    sections: [
      {
        heading: 'Reuse is the biggest risk',
        body: 'When any site is breached, attackers try the leaked email-and-password pairs on hundreds of other services automatically. This is called credential stuffing. A unique password per account means one breach stays one breach.',
      },
      {
        heading: 'Length beats complexity',
        body: 'Each extra character multiplies the work for an attacker. A passphrase of four or more random words is both long and memorable. Predictable patterns — a capital first letter, a number and “!” at the end — add far less than they appear to.',
      },
      {
        heading: 'Let a password manager do it',
        body: 'Nobody can remember 100 unique passwords. A password manager (such as iCloud Keychain or a reputable standalone manager) generates, stores and fills them, and only fills on the real website — which also protects you from look-alike phishing sites.',
        bullets: [
          'Protect the manager with a strong, unique passphrase and two-factor authentication.',
          'Memorise only a few: the manager, your main email and your device passcode.',
          'Change a password immediately if it appears in a breach.',
        ],
      },
    ],
    keyPoints: [
      'Unique for every account matters more than clever.',
      'Long passphrases beat short, complex passwords.',
      'A password manager also refuses to fill on fake sites.',
      'SENTINEL never asks for or stores your passwords.',
    ],
    quiz: [
      {
        question: 'Which is the strongest choice for a new account?',
        options: ['Summer2024!', 'A random 4–5 word passphrase from a generator', 'Your usual password with the site name added'],
        answer: 1,
        explanation: 'Generated passphrases are long and unpredictable. Variations on a base password are easy for cracking tools to guess once one version leaks.',
      },
      {
        question: 'What is credential stuffing?',
        options: ['Guessing a password letter by letter', 'Trying leaked logins from one breach on other sites', 'Storing too many passwords'],
        answer: 1,
        explanation: 'It is automated and cheap, which is why password reuse is so dangerous.',
      },
    ],
    related: [
      { label: 'Generate a passphrase', route: '/tools/passphrase' },
      { label: 'Test password strength (on device)', route: '/tools/password' },
    ],
  },
  {
    id: 'authentication',
    title: 'Two-factor & passkeys',
    icon: 'lock',
    minutes: 5,
    summary: 'The different kinds of second factor, how strong each is, and how passkeys remove passwords altogether.',
    sections: [
      {
        heading: 'Why a second factor matters',
        body: 'Two-factor authentication (2FA) means a stolen password alone is no longer enough. It stops the overwhelming majority of automated account takeovers.',
      },
      {
        heading: 'Not all factors are equal',
        body: 'From strongest to weakest:',
        bullets: [
          'Passkeys and hardware security keys — bound to the real website, so they cannot be phished.',
          'Authenticator apps — codes generated on your device; can be phished if you type them into a fake site.',
          'SMS codes — vulnerable to SIM-swap and interception, but much better than nothing.',
          'Email codes — only as strong as your email account.',
        ],
      },
      {
        heading: 'Passkeys',
        body: 'A passkey is a cryptographic key stored on your device and synced through your platform’s keychain. You sign in with Face ID or your passcode, and the key only works on the website that created it. There is no password to leak or type into a fake page.',
      },
      {
        heading: 'Plan your recovery',
        body: 'Before enabling 2FA, save backup codes somewhere safe (a password manager works well) and add a second recovery method. Losing your phone should be an inconvenience, not a lockout.',
      },
    ],
    keyPoints: [
      'Any 2FA is far better than none.',
      'Passkeys and security keys resist phishing.',
      'Move important accounts away from SMS when you can.',
      'Save backup codes before you need them.',
    ],
    quiz: [
      {
        question: 'Why are passkeys resistant to phishing?',
        options: ['They are longer than passwords', 'They only work on the genuine website that created them', 'They expire every 30 seconds'],
        answer: 1,
        explanation: 'The browser and the passkey check the website’s real domain, so a look-alike site simply cannot use it.',
      },
      {
        question: 'What is the main weakness of SMS codes?',
        options: ['They are too short', 'Attackers can take over your phone number (SIM swap)', 'They cost money'],
        answer: 1,
        explanation: 'If someone convinces your carrier to move your number, they receive your codes. A carrier account PIN helps prevent this.',
      },
    ],
    related: [{ label: 'Open the 2FA planner', route: '/tools/two-factor' }],
  },
  {
    id: 'breaches',
    title: 'Understanding data breaches',
    icon: 'database',
    minutes: 4,
    summary: 'What a breach is, what a result from a breach lookup really means, and what to do about it.',
    sections: [
      {
        heading: 'What a breach is',
        body: 'A breach is when an organisation’s data is accessed or published without permission. Your email being “in a breach” means that service held data about you that was exposed — not that your phone or computer was hacked.',
      },
      {
        heading: 'Read the data classes',
        body: 'What matters is which types of data were exposed.',
        bullets: [
          'Passwords (even hashed) — change that password and anywhere it was reused.',
          'Phone numbers and addresses — expect more targeted scams.',
          'Security questions — change the answers; treat them like passwords.',
          'Financial data — watch statements and consider a credit freeze.',
        ],
      },
      {
        heading: 'What a lookup can and cannot tell you',
        body: 'Breach services only know about breaches that became public and were added to their database. A clean result is good news, not a guarantee. SENTINEL shows which service answered and when.',
      },
    ],
    keyPoints: [
      'A breach exposes data held by a company, not your device.',
      'Act on the data classes, starting with passwords.',
      'A clean lookup is not proof nothing leaked.',
      'Expect phishing that uses leaked details to seem credible.',
    ],
    quiz: [
      {
        question: 'Your email appears in a breach that exposed hashed passwords. What should you do first?',
        options: ['Delete your email account', 'Change that service’s password and anywhere you reused it', 'Nothing, hashed passwords are safe'],
        answer: 1,
        explanation: 'Weak hashed passwords are often cracked. Reuse is the real risk, so change it everywhere it was used.',
      },
      {
        question: 'A breach lookup finds nothing for your email. This means…',
        options: ['None of your data has ever leaked', 'No known, indexed breach includes this address', 'Your accounts are secure'],
        answer: 1,
        explanation: 'Only public, indexed breaches can be found. Keep good habits regardless.',
      },
    ],
    related: [{ label: 'Check an email address', route: '/exposure' }],
  },
  {
    id: 'browser',
    title: 'Browser security',
    icon: 'globe',
    minutes: 3,
    summary: 'Updates, extensions, downloads and what the padlock really means.',
    sections: [
      {
        heading: 'The padlock is not a trust badge',
        body: 'HTTPS means the connection is encrypted, not that the site is honest. Most phishing sites use HTTPS. Judge the domain, not the padlock.',
      },
      {
        heading: 'Keep it lean and current',
        body: 'Browsers patch serious vulnerabilities constantly, so keep automatic updates on.',
        bullets: [
          'Remove extensions you do not actively use — they can read pages you visit.',
          'Only install extensions from the official store with a clear, reputable publisher.',
          'Treat unexpected downloads and “update your browser” pop-ups as suspicious.',
          'Deny notification permission prompts from sites you do not know.',
        ],
      },
    ],
    keyPoints: ['HTTPS ≠ trustworthy.', 'Fewer extensions, fewer risks.', 'Updates are security fixes.', 'Block unknown sites from sending notifications.'],
    quiz: [
      {
        question: 'A site shows a padlock in the address bar. This proves…',
        options: ['The site is legitimate', 'The connection to it is encrypted', 'The site has been reviewed by your browser'],
        answer: 1,
        explanation: 'Certificates are free and automatic; attackers use them too.',
      },
    ],
    related: [{ label: 'Check a website', route: '/exposure/website' }],
  },
  {
    id: 'network',
    title: 'Home network security',
    icon: 'wifi.router',
    minutes: 4,
    summary: 'The router settings that matter most and why they protect every device in your home.',
    sections: [
      {
        heading: 'Your router is a security device',
        body: 'Every device in your home reaches the internet through your router. If its admin page is protected by a default password or its firmware is years old, everything behind it is easier to attack.',
        bullets: [
          'Change the router’s admin password from the default.',
          'Turn on automatic firmware updates, or check for updates a few times a year.',
          'Use WPA3 (or WPA2-AES if WPA3 is unavailable) with a long Wi-Fi password.',
          'Disable WPS and remote administration unless you need them.',
          'Put smart-home gadgets on a guest network if your router supports it.',
        ],
      },
      {
        heading: 'What SENTINEL can check',
        body: 'Apps on iPhone cannot inspect your router’s configuration. SENTINEL records these as manual checks that you confirm yourself.',
      },
    ],
    keyPoints: ['Change default admin passwords.', 'Keep firmware updated.', 'Use WPA3/WPA2-AES.', 'Isolate smart devices on a guest network.'],
    quiz: [
      {
        question: 'Which router setting gives attackers the easiest way in?',
        options: ['A long Wi-Fi password', 'The default admin password', 'WPA3 encryption'],
        answer: 1,
        explanation: 'Default credentials are published online for nearly every router model.',
      },
    ],
  },
  {
    id: 'public-wifi',
    title: 'Public Wi-Fi',
    icon: 'wifi',
    minutes: 3,
    summary: 'What is actually risky on café and airport networks today, and simple precautions.',
    sections: [
      {
        heading: 'Better than it used to be',
        body: 'Because most sites and apps now use HTTPS, someone on the same network generally cannot read your passwords or messages. The main risks today are fake hotspots and captive portals that phish for logins.',
        bullets: [
          'Confirm the exact network name with staff — attackers create look-alikes.',
          'Be suspicious of Wi-Fi login pages that ask for an email password or card details.',
          'Turn off auto-join for networks you do not trust.',
          'Use your phone’s personal hotspot for sensitive tasks if in doubt.',
          'A reputable VPN adds privacy from the network operator, but is not required for HTTPS sites.',
        ],
      },
    ],
    keyPoints: ['Verify the network name.', 'Never enter account passwords in a captive portal.', 'Disable auto-join for public networks.', 'Hotspot when in doubt.'],
    quiz: [
      {
        question: 'An airport Wi-Fi page asks you to log in with your email account password. You should…',
        options: ['Enter it — airports need it', 'Close it; a Wi-Fi portal never needs your email password', 'Enter it but change it later'],
        answer: 1,
        explanation: 'Captive portals may ask you to accept terms or enter an email address, never your email password.',
      },
    ],
  },
  {
    id: 'malware',
    title: 'Malware & unsafe apps',
    icon: 'bug',
    minutes: 3,
    summary: 'How malicious software spreads and why updates and official app stores matter.',
    sections: [
      {
        heading: 'How it gets in',
        body: 'Malware usually arrives because someone was persuaded to install it: a fake update, a cracked app, a “required” viewer for a document, or a configuration profile sent by a stranger.',
        bullets: [
          'Install apps only from the official App Store or the developer’s verified site.',
          'Never install configuration or device-management profiles from people you do not trust.',
          'Keep the OS updated — most attacks use flaws that are already fixed.',
          'Do not jailbreak or root a device you rely on for banking or work.',
        ],
      },
      {
        heading: 'About “virus scanner” apps',
        body: 'iPhone apps are sandboxed and cannot inspect other apps. An iOS app claiming to scan your phone for viruses cannot do what it says. SENTINEL deliberately does not make that claim.',
      },
    ],
    keyPoints: ['Official stores only.', 'Updates close the doors malware uses.', 'Be wary of profiles and “viewers”.', 'No iOS app can scan other apps.'],
    quiz: [
      {
        question: 'A website says your iPhone is infected and offers a cleaner app. This is…',
        options: ['A useful warning', 'A scam — websites cannot scan your phone', 'Normal Apple behaviour'],
        answer: 1,
        explanation: 'Websites have no way to inspect your device. These pop-ups exist to scare you into installing something or paying.',
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy settings',
    icon: 'hand',
    minutes: 3,
    summary: 'App permissions, tracking and locking down your lock screen.',
    sections: [
      {
        heading: 'Least privilege',
        body: 'Give each app only the access it needs for what you use it for. Review permissions occasionally — apps gather access over time.',
        bullets: [
          'Location: prefer “While Using” and turn off Precise Location for apps that do not need it.',
          'Photos: grant selected photos instead of full library access.',
          'Tracking: refuse “Allow apps to request to track” globally if you prefer.',
          'Lock screen: hide notification previews when locked.',
          'Bluetooth, microphone and local network: only for apps that clearly need them.',
        ],
      },
    ],
    keyPoints: ['Grant the minimum.', 'Review permissions twice a year.', 'Hide previews on the lock screen.', 'Decline tracking by default.'],
    quiz: [
      {
        question: 'A flashlight app asks for your contacts. Best response?',
        options: ['Allow — apps need contacts', 'Don’t allow; it has no reason to need them', 'Allow once'],
        answer: 1,
        explanation: 'Permissions unrelated to the app’s purpose are a red flag and a privacy cost.',
      },
    ],
    related: [{ label: 'Run the privacy audit', route: '/checklist/privacy' }],
  },
  {
    id: 'footprint',
    title: 'Your digital footprint',
    icon: 'person.search',
    minutes: 4,
    summary: 'What people can learn about you publicly and how to reduce it.',
    sections: [
      {
        heading: 'Why it matters',
        body: 'Scammers use public details — your employer, pet’s name, birthday, school, family members — to make messages believable and to guess security answers.',
        bullets: [
          'Search your name, email and phone number in a search engine occasionally.',
          'Set social profiles to private or friends-only and review old public posts.',
          'Avoid quizzes that ask for “your first car” or “your mother’s maiden name”.',
          'Use data-broker opt-out pages where your local laws provide them.',
          'Consider an email alias for shopping and newsletters.',
        ],
      },
      {
        heading: 'What SENTINEL does not do',
        body: 'SENTINEL does not crawl the web or social networks for you. The footprint checklist guides you through searching yourself, so you stay in control of what is looked up.',
      },
    ],
    keyPoints: ['Public details fuel convincing scams.', 'Lock down social profiles.', 'Security answers should not be guessable.', 'Use aliases where you can.'],
    quiz: [
      {
        question: 'Why should you avoid “What was your first pet’s name?” social-media games?',
        options: ['They are boring', 'They collect common security-question answers', 'They use a lot of data'],
        answer: 1,
        explanation: 'These posts collect exactly the answers many sites use for account recovery.',
      },
    ],
    related: [{ label: 'Footprint checklist', route: '/checklist/footprint' }],
  },
  {
    id: 'scams',
    title: 'Common scams',
    icon: 'warning',
    minutes: 4,
    summary: 'Investment, romance, marketplace and tech-support scams and their tell-tale signs.',
    sections: [
      {
        heading: 'Patterns that repeat',
        body: 'Scams change their story but rarely their shape.',
        bullets: [
          'Payment by gift card, crypto or wire transfer — irreversible methods.',
          'Guaranteed or unusually high returns — real investments carry risk.',
          'A new online contact who quickly moves the chat to another app and talks about money.',
          'Marketplace buyers who “overpay” and ask for a refund, or send you a link to “receive” payment.',
          'Tech support that contacts you first, or a pop-up with a phone number.',
        ],
      },
      {
        heading: 'If it already happened',
        body: 'Act fast and without shame — these scams are run by professionals. Contact your bank immediately, change passwords on affected accounts, and report the scam to your local authorities or consumer protection agency.',
      },
    ],
    keyPoints: ['Irreversible payment methods are a red flag.', 'Guaranteed returns do not exist.', 'Real support does not cold-call you.', 'Report quickly — speed improves recovery.'],
    quiz: [
      {
        question: 'A marketplace buyer sends a link so you can “receive the payment” by entering your card details. This is…',
        options: ['How marketplace payments work', 'A scam to steal your card details', 'Safe if the site has a padlock'],
        answer: 1,
        explanation: 'You never need to enter your card details to receive money.',
      },
    ],
    related: [{ label: 'Incident preparation checklist', route: '/checklist/incident' }],
  },
];

export const lessonById = (id: string) => lessons.find((l) => l.id === id);
