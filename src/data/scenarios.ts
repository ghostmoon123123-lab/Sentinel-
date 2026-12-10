import type { IconName } from '@/components/ui/icon';

/**
 * Interactive practice scenarios. All messages are simulations shown inside
 * SENTINEL: links are rendered as text and are never opened, and every
 * organisation is fictional.
 */

export type Artifact =
  | { kind: 'sms'; sender: string; body: string; time: string }
  | { kind: 'email'; fromName: string; fromAddress: string; subject: string; body: string; linkText?: string; linkUrl?: string; time: string }
  | { kind: 'call'; caller: string; lines: string[] }
  | { kind: 'url'; context: string; url: string }
  | { kind: 'dm'; app: string; name: string; body: string; time: string };

export type Round = {
  id: string;
  artifact: Artifact;
  prompt: string;
  options: string[];
  answer: number;
  /** Clues the user should have noticed. `good` clues are reassuring. */
  clues: { text: string; good?: boolean }[];
  explanation: string;
  bestAction: string;
};

export type Scenario = {
  id: string;
  title: string;
  icon: IconName;
  minutes: number;
  summary: string;
  intro: string;
  rounds: Round[];
};

const JUDGE = ['Looks legitimate', 'Suspicious'];

export const scenarios: Scenario[] = [
  {
    id: 'parcel-sms',
    title: 'Parcel & payment texts',
    icon: 'message',
    minutes: 3,
    summary: 'Five text messages. Decide which are genuine and which are smishing.',
    intro: 'You are expecting a delivery this week. Over the next few days these texts arrive. For each one, decide whether it looks legitimate or suspicious.',
    rounds: [
      {
        id: 'p1',
        artifact: {
          kind: 'sms',
          sender: '+44 7491 552 019',
          time: 'Today 08:12',
          body: 'Parcelway: Your parcel could not be delivered due to an unpaid customs fee of £1.45. Pay within 12 hours or it will be returned: https://parcelway-redelivery.help/p/8KD2',
        },
        prompt: 'Is this text legitimate?',
        options: JUDGE,
        answer: 1,
        clues: [
          { text: 'Small fee + short deadline — designed to make paying feel trivial and urgent.' },
          { text: 'Sent from an ordinary mobile number, not a registered short sender.' },
          { text: 'The link’s real domain is parcelway-redelivery.help, not the courier’s site.' },
        ],
        explanation: 'This is the classic delivery-fee smish. The tiny fee is a hook to collect your full card details on the fake payment page.',
        bestAction: 'Do not tap. Check your tracking number in the courier’s official app or by typing its address yourself, then delete and report the text.',
      },
      {
        id: 'p2',
        artifact: {
          kind: 'sms',
          sender: 'Parcelway',
          time: 'Today 10:40',
          body: 'Your Parcelway delivery 4821 is due today 13:00–14:00. Track it or change delivery in the Parcelway app. Reply STOP to opt out.',
        },
        prompt: 'Is this text legitimate?',
        options: JUDGE,
        answer: 0,
        clues: [
          { text: 'No link, no payment request, no deadline pressure.', good: true },
          { text: 'Points you to the official app rather than a website.', good: true },
          { text: 'Matches a delivery you were expecting.', good: true },
        ],
        explanation: 'A genuine notification typically informs you without demanding action. Note that sender names can be spoofed, so the safest move is still to use the app.',
        bestAction: 'Fine to rely on — and if you want to act, do it from the app you already have.',
      },
      {
        id: 'p3',
        artifact: {
          kind: 'sms',
          sender: 'NorthwindBank',
          time: 'Yesterday 21:03',
          body: 'NORTHWIND: A payment of £849.00 to ELECTRO-WORLD was attempted. If this was NOT you, call our fraud team immediately on 020 3966 1180.',
        },
        prompt: 'Is this text legitimate?',
        options: JUDGE,
        answer: 1,
        clues: [
          { text: 'A frightening, specific amount to trigger panic.' },
          { text: 'Gives you a phone number to call instead of telling you to use the number on your card.' },
          { text: 'Sender names like “NorthwindBank” can be spoofed and appear in the same thread as real messages.' },
        ],
        explanation: 'Scammers increasingly avoid links. The number connects to a “fraud team” that talks you into moving money or reading out codes.',
        bestAction: 'Call the number printed on your card or open the bank’s app to check recent transactions.',
      },
      {
        id: 'p4',
        artifact: {
          kind: 'sms',
          sender: '48291',
          time: 'Today 12:01',
          body: '382 914 is your Contoso verification code. Don’t share this code with anyone; our staff will never ask for it.',
        },
        prompt: 'You just tried to sign in to Contoso. Is this text legitimate?',
        options: JUDGE,
        answer: 0,
        clues: [
          { text: 'You triggered it yourself moments ago.', good: true },
          { text: 'It warns you not to share it and contains no link.', good: true },
        ],
        explanation: 'This is a normal one-time code. Context is everything: the same message arriving when you did not sign in means someone has your password.',
        bestAction: 'Use it to sign in. If a code ever arrives unexpectedly, change that account’s password.',
      },
      {
        id: 'p5',
        artifact: {
          kind: 'sms',
          sender: '+1 (415) 555-0142',
          time: 'Today 15:22',
          body: 'Hi, this is Parcelway support. We sent a code by mistake to your number, could you please send it back so we can re-route your parcel? Thanks!',
        },
        prompt: 'Is this text legitimate?',
        options: JUDGE,
        answer: 1,
        clues: [
          { text: 'Asks you to forward a verification code.' },
          { text: '“Sent by mistake” is a common pretext for account takeover.' },
          { text: 'Support never needs you to send them a code.' },
        ],
        explanation: 'The code is almost certainly for one of your accounts (often messaging apps). Sending it lets the attacker take the account over.',
        bestAction: 'Never send codes. Make sure 2FA or a registration PIN is enabled on your messaging app.',
      },
    ],
  },
  {
    id: 'inbox',
    title: 'The suspicious inbox',
    icon: 'envelope',
    minutes: 4,
    summary: 'A simulated inbox with five emails. Spot the phish.',
    intro: 'Here is a morning’s worth of email. Links are shown as text so you can inspect them — nothing here can be opened.',
    rounds: [
      {
        id: 'e1',
        artifact: {
          kind: 'email',
          fromName: 'Contoso Mail Security',
          fromAddress: 'no-reply@contoso-mailsecurity.net',
          subject: 'Action required: mailbox storage 99% full',
          body: 'Dear user,\n\nYour mailbox has reached 99% of its storage. Incoming messages will be rejected in 24 hours. Verify your account to receive 50 GB of free space.',
          linkText: 'Verify mailbox',
          linkUrl: 'https://contoso-mailsecurity.net/verify?u=8812',
          time: '07:58',
        },
        prompt: 'Is this email legitimate?',
        options: JUDGE,
        answer: 1,
        clues: [
          { text: '“Dear user” — your real provider knows your name.' },
          { text: 'Deadline and a reward to make you act fast.' },
          { text: 'Sender domain is contoso-mailsecurity.net, not your mail provider.' },
        ],
        explanation: 'Mailbox-quota warnings are one of the most common credential-phishing lures. The “verify” page asks for your email password.',
        bestAction: 'Check storage in your mail app’s settings directly. Report the message as phishing.',
      },
      {
        id: 'e2',
        artifact: {
          kind: 'email',
          fromName: 'Northwind Bank',
          fromAddress: 'statements@email.northwindbank.com',
          subject: 'Your November statement is ready',
          body: 'Hi Sam,\n\nYour statement for the account ending 4417 is now available. For your security, this email contains no links. Sign in through the Northwind app or northwindbank.com to view it.',
          time: '08:30',
        },
        prompt: 'Is this email legitimate?',
        options: JUDGE,
        answer: 0,
        clues: [
          { text: 'Uses your name and a partial account number.', good: true },
          { text: 'No links or attachments; tells you to go to the app yourself.', good: true },
          { text: 'Sent from a subdomain of the bank’s real domain.', good: true },
        ],
        explanation: 'Good banks send informational emails like this one. Even so, following its advice — opening the app yourself — keeps you safe if it were spoofed.',
        bestAction: 'Open the bank app if you want to read the statement.',
      },
      {
        id: 'e3',
        artifact: {
          kind: 'email',
          fromName: 'Jordan Lee (CEO)',
          fromAddress: 'jordan.lee.office@freemail.example',
          subject: 'Quick favour — confidential',
          body: 'Are you at your desk? I need you to purchase 5 gift cards for a client presentation today. I’m in meetings and can’t talk — just email me the codes. Will reimburse.',
          time: '09:14',
        },
        prompt: 'Is this email legitimate?',
        options: JUDGE,
        answer: 1,
        clues: [
          { text: 'Executive name with a personal, free email address.' },
          { text: 'Gift cards — untraceable and irreversible.' },
          { text: '“Can’t talk” prevents you from verifying by phone.' },
        ],
        explanation: 'This is business email compromise (CEO fraud). The request is designed to avoid every normal check.',
        bestAction: 'Verify with the person through a known number or in person, and forward the email to your IT/security team.',
      },
      {
        id: 'e4',
        artifact: {
          kind: 'email',
          fromName: 'Docs Share',
          fromAddress: 'share@d0cs-share.app',
          subject: 'Alex shared “Q4 salary adjustments.xlsx” with you',
          body: 'Alex has shared a file with you. Sign in with your work account to view.',
          linkText: 'Open document',
          linkUrl: 'https://d0cs-share.app/login?redirect=salary',
          time: '10:05',
        },
        prompt: 'Is this email legitimate?',
        options: JUDGE,
        answer: 1,
        clues: [
          { text: 'Curiosity bait — a salary file you were not expecting.' },
          { text: 'Look-alike domain with a zero in place of the letter “o”.' },
          { text: 'Asks for your work login on a site that is not your company’s.' },
        ],
        explanation: 'Fake document-share notifications harvest work credentials. A password manager would refuse to autofill here — a useful warning sign.',
        bestAction: 'Open your organisation’s file-sharing app directly and check “Shared with me”, or ask Alex through chat.',
      },
      {
        id: 'e5',
        artifact: {
          kind: 'email',
          fromName: 'Contoso Account',
          fromAddress: 'account-security@contoso.com',
          subject: 'New sign-in on iPhone',
          body: 'We noticed a new sign-in to your Contoso account from iPhone (Safari) near London, UK at 10:42. If this was you, there’s nothing to do. If not, review your activity from Settings › Security in the Contoso app.',
          time: '10:43',
        },
        prompt: 'You did just sign in on your new iPhone. Is this email legitimate?',
        options: JUDGE,
        answer: 0,
        clues: [
          { text: 'Matches something you just did.', good: true },
          { text: 'Sent from the provider’s main domain.', good: true },
          { text: 'Directs you to the app rather than a link.', good: true },
        ],
        explanation: 'Sign-in alerts are a genuine security feature. Take them seriously when they do not match anything you did.',
        bestAction: 'Nothing to do. If you hadn’t signed in, change the password from within the app and review sessions.',
      },
    ],
  },
  {
    id: 'support-call',
    title: 'The helpful caller',
    icon: 'people',
    minutes: 3,
    summary: 'A phone call from “your bank’s fraud team”. Choose what to say at each step.',
    intro: 'Your phone rings. The caller ID shows “Northwind Bank”. Choose the best response at each point in the call.',
    rounds: [
      {
        id: 'c1',
        artifact: {
          kind: 'call',
          caller: 'Northwind Bank',
          lines: [
            '“Hello, this is Daniel from Northwind Bank’s fraud department. We’ve detected suspicious payments on your account. Before we continue, can you confirm your full card number for security?”',
          ],
        },
        prompt: 'What do you do?',
        options: ['Read out the card number — the caller ID says it is the bank', 'Say you will call back on the number on your card, then hang up', 'Give only the last four digits'],
        answer: 1,
        clues: [
          { text: 'Caller ID can be spoofed to show any name or number.' },
          { text: 'The bank called you — you cannot verify who they are.' },
        ],
        explanation: 'Hanging up and calling the number on your card is always acceptable to a real bank. Use a different phone or wait a few minutes, as some scammers keep the line open.',
        bestAction: 'Hang up, then call the number on the back of your card.',
      },
      {
        id: 'c2',
        artifact: {
          kind: 'call',
          caller: 'Northwind Bank',
          lines: [
            '“I understand your caution. To prove I’m from the bank I’ll send a code to your phone now. Please read it back so I can verify you.”',
          ],
        },
        prompt: 'A code arrives. What do you do?',
        options: ['Read it back — they proved it by sending it', 'Do not share it; end the call', 'Share only half of it'],
        answer: 1,
        clues: [
          { text: 'The “proof” is a code triggered by the caller logging in as you.' },
          { text: 'Codes are for you to type, never to say to anyone.' },
        ],
        explanation: 'This is how account takeovers bypass 2FA. The code the caller triggers is exactly what they need.',
        bestAction: 'End the call. If you shared anything, contact the bank immediately via the official number.',
      },
      {
        id: 'c3',
        artifact: {
          kind: 'call',
          caller: 'Unknown',
          lines: [
            '“Your account is compromised. To protect your savings we need you to transfer them to a secure holding account we’ve set up in your name. I’ll give you the details now.”',
          ],
        },
        prompt: 'What does this request tell you?',
        options: ['The bank is protecting you', 'It is certainly a scam — banks never ask you to move money to a “safe account”', 'You should move only half'],
        answer: 1,
        clues: [{ text: '“Safe account” transfers are a hallmark of authorised push-payment fraud.' }],
        explanation: 'Money sent by bank transfer is very hard to recover. No legitimate bank will ever ask you to move funds to protect them.',
        bestAction: 'Hang up and report it to your bank and local fraud reporting service.',
      },
    ],
  },
  {
    id: 'spot-the-link',
    title: 'Spot the real link',
    icon: 'link',
    minutes: 3,
    summary: 'Five web addresses. Which ones really belong to the company they mention?',
    intro: 'Practise reading web addresses. The real domain sits right before the first single “/”. Decide if each address really belongs to the named organisation.',
    rounds: [
      {
        id: 'l1',
        artifact: { kind: 'url', context: 'Claims to be Northwind Bank (real site: northwindbank.com)', url: 'https://northwindbank.com.account-verify.co/login' },
        prompt: 'Is this Northwind Bank’s website?',
        options: ['Yes, it belongs to Northwind Bank', 'No, it belongs to someone else'],
        answer: 1,
        clues: [{ text: 'The real domain is account-verify.co; “northwindbank.com” is just a sub-label.' }],
        explanation: 'Attackers put the brand at the start so it is what you see first on a small screen.',
        bestAction: 'Type northwindbank.com yourself or use the app.',
      },
      {
        id: 'l2',
        artifact: { kind: 'url', context: 'Claims to be Northwind Bank (real site: northwindbank.com)', url: 'https://secure.northwindbank.com/statements' },
        prompt: 'Is this Northwind Bank’s website?',
        options: ['Yes, it belongs to Northwind Bank', 'No, it belongs to someone else'],
        answer: 0,
        clues: [{ text: 'Ends in northwindbank.com right before the first “/”. “secure.” is a subdomain the bank controls.', good: true }],
        explanation: 'Subdomains to the left of the real domain are controlled by the domain owner.',
        bestAction: 'This is the genuine domain — still prefer bookmarks or the app.',
      },
      {
        id: 'l3',
        artifact: { kind: 'url', context: 'Claims to be Contoso (real site: contoso.com)', url: 'https://www.contoso-support.com/reset' },
        prompt: 'Is this Contoso’s website?',
        options: ['Yes, it belongs to Contoso', 'No, it belongs to someone else'],
        answer: 1,
        clues: [{ text: 'contoso-support.com is a completely separate domain from contoso.com — anyone can register it.' }],
        explanation: 'Hyphenated add-ons like -support, -login or -secure are common in phishing domains.',
        bestAction: 'Go to contoso.com directly and navigate to the help section.',
      },
      {
        id: 'l4',
        artifact: { kind: 'url', context: 'Claims to be Parcelway (real site: parcelway.com)', url: 'https://parcelvvay.com/track' },
        prompt: 'Is this Parcelway’s website?',
        options: ['Yes, it belongs to Parcelway', 'No, it belongs to someone else'],
        answer: 1,
        clues: [{ text: 'Look closely: “vv” instead of “w”. A homoglyph look-alike.' }],
        explanation: 'Look-alike characters are hard to spot on a phone. Password managers and passkeys catch these because they match the exact domain.',
        bestAction: 'Use the courier’s app or a saved bookmark.',
      },
      {
        id: 'l5',
        artifact: { kind: 'url', context: 'Claims to be Contoso (real site: contoso.com)', url: 'https://contoso.com/account/security' },
        prompt: 'Is this Contoso’s website?',
        options: ['Yes, it belongs to Contoso', 'No, it belongs to someone else'],
        answer: 0,
        clues: [{ text: 'The domain right before the first “/” is exactly contoso.com.', good: true }],
        explanation: 'Simple and exact. The path after the slash does not change who owns the site.',
        bestAction: 'Genuine — but reaching it from a bookmark is still the better habit.',
      },
    ],
  },
  {
    id: 'messages',
    title: 'Friends & strangers',
    icon: 'bubble.left.and.bubble.right',
    minutes: 3,
    summary: 'Chat messages from “family”, a marketplace buyer and a new online friend.',
    intro: 'These messages arrive in chat apps. Decide which ones are safe to go along with.',
    rounds: [
      {
        id: 'm1',
        artifact: { kind: 'dm', app: 'Messages', name: 'Unknown number', time: '19:02', body: 'Hi Mum it’s me, I dropped my phone and this is my new number. Can you save it? Also I need to pay a bill today and my banking app is locked, can you send £380 and I’ll pay you back tomorrow ❤️' },
        prompt: 'Is this safe to act on?',
        options: ['Safe — it’s family', 'Suspicious — verify first'],
        answer: 1,
        clues: [
          { text: 'New number + urgent money request.' },
          { text: 'No name used and an excuse for why they can’t call.' },
        ],
        explanation: 'The “Hi Mum/Dad” scam relies on love and urgency. A quick call to the old number or a family code word ends it.',
        bestAction: 'Call the old number or ask a question only your child would know before sending anything.',
      },
      {
        id: 'm2',
        artifact: { kind: 'dm', app: 'Marketplace', name: 'Buyer', time: '14:15', body: 'I’ll take the bike for full price. I’ve paid via SafePay — click here to confirm receipt and enter your card to receive funds: safepay-confirm.shop/r/221' },
        prompt: 'Is this safe to act on?',
        options: ['Safe — they have paid', 'Suspicious — it’s a card-harvesting trick'],
        answer: 1,
        clues: [
          { text: 'You never need to enter card details to receive money.' },
          { text: 'Moves the payment off the marketplace’s own system.' },
        ],
        explanation: 'Fake “confirm payment” pages steal card details. Real marketplace payments show up in the marketplace app.',
        bestAction: 'Only accept payment through the marketplace’s built-in system, or cash on collection.',
      },
      {
        id: 'm3',
        artifact: { kind: 'dm', app: 'Messages', name: 'Priya (saved contact)', time: '11:30', body: 'Running 10 min late for lunch, grab us a table? 🙂' },
        prompt: 'Is this safe to act on?',
        options: ['Safe — ordinary message', 'Suspicious'],
        answer: 0,
        clues: [
          { text: 'Saved contact, normal context, no request for money, codes or links.', good: true },
        ],
        explanation: 'Most messages are exactly what they look like. The red flags are requests for money, codes, credentials or installs.',
        bestAction: 'Enjoy lunch.',
      },
      {
        id: 'm4',
        artifact: { kind: 'dm', app: 'Social app', name: 'Chris (met online 2 weeks ago)', time: '22:47', body: 'My uncle’s crypto platform made me 40% this month, it’s guaranteed. I can help you open an account, start with just £500 — but don’t tell anyone, he only takes people I invite.' },
        prompt: 'Is this safe to act on?',
        options: ['Safe — it’s a friend’s tip', 'Suspicious — investment scam'],
        answer: 1,
        clues: [
          { text: 'Guaranteed high returns.' },
          { text: 'Secrecy and exclusivity.' },
          { text: 'A recent online contact steering toward money.' },
        ],
        explanation: 'This is the pattern of “pig-butchering” romance-investment scams. Early “profits” are fake numbers on a website.',
        bestAction: 'Do not invest. Stop contact and report the profile.',
      },
    ],
  },
];

export const scenarioById = (id: string) => scenarios.find((s) => s.id === id);
