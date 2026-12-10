import { importanceInfo, twoFactorInfo } from '@/data/catalog';
import { daysSince } from '@/lib/dates';
import { normalizeEmail } from '@/lib/validation';
import type { Account, EmailMonitor } from '@/store/types';

import type { CheckResult, Control, Recommendation, SecurityCheck, Severity } from '../types';
import { breachExposesPasswords } from './exposure';

type Rec = CheckResult['recommendations'][number];

export const TWO_FA_POINTS: Record<Account['twoFactor'], number | null> = {
  passkey: 1,
  'security-key': 1,
  authenticator: 0.875,
  sms: 0.5,
  email: 0.375,
  none: 0,
  unknown: null,
};

function bySeverity(importance: Account['importance'], map: Record<Account['importance'], Severity>) {
  return map[importance];
}

/** Monitored emails with password-exposing breaches the user has not responded to. */
function unaddressedPasswordBreaches(emails: EmailMonitor[], login?: string) {
  if (!login) return [];
  const email = emails.find((e) => e.email === normalizeEmail(login));
  if (!email?.breaches) return [];
  return email.breaches.filter((b) => breachExposesPasswords(b) && !email.addressed[b.name]);
}

export const accountsCheck: SecurityCheck = {
  id: 'accounts',
  category: 'accounts',
  run({ ws, now }) {
    const controls: Control[] = [];
    const recommendations: Rec[] = [];

    if (ws.accounts.length === 0) {
      recommendations.push({
        id: 'gap:accounts:none',
        kind: 'gap',
        category: 'accounts',
        severity: 'info',
        title: 'Add your most important accounts',
        summary: 'Account protection cannot be assessed until you add accounts.',
        explanation:
          'Start with the accounts that would hurt most to lose: your primary email, Apple Account, bank and password manager. SENTINEL never asks for passwords — only how each account is protected.',
        evidence: { source: 'unavailable', detail: 'No accounts have been added yet.' },
        confidence: 'high',
        action: { label: 'Add an account', steps: [], route: '/account-form' },
        controlIds: [],
      });
      return { controls, recommendations };
    }

    if (!ws.accounts.some((a) => a.category === 'email')) {
      recommendations.push({
        id: 'gap:accounts:no-email',
        kind: 'gap',
        category: 'accounts',
        severity: 'info',
        title: 'Add your primary email account',
        summary: 'Your inbox can reset most other passwords.',
        explanation:
          'Email is the master key for password resets. Including it lets SENTINEL check whether the account protecting everything else is itself well protected.',
        evidence: { source: 'unavailable', detail: 'No account in the Email category.' },
        confidence: 'high',
        action: { label: 'Add email account', steps: [], route: { pathname: '/account-form', params: { category: 'email' } } },
        controlIds: [],
      });
    }

    for (const a of ws.accounts) {
      const w = importanceInfo[a.importance].weight;
      const entity = { type: 'account' as const, id: a.id, label: a.service };
      const route = { pathname: '/accounts/[id]' as const, params: { id: a.id } };
      const unknowns: string[] = [];

      // — Two-step verification —
      const tfId = `acct:${a.id}:2fa`;
      const tfPoints = TWO_FA_POINTS[a.twoFactor];
      if (tfPoints === null) {
        unknowns.push('two-step verification');
        controls.push({ id: tfId, category: 'accounts', label: 'Two-step verification', entity: a.service, earned: 0, possible: 0, status: 'unknown', evidence: 'unavailable' });
      } else {
        controls.push({
          id: tfId,
          category: 'accounts',
          label: 'Two-step verification',
          entity: a.service,
          earned: 4 * w * tfPoints,
          possible: 4 * w,
          status: tfPoints === 1 ? 'pass' : tfPoints === 0 ? 'fail' : 'partial',
          evidence: 'user-reported',
        });
      }

      const breached = unaddressedPasswordBreaches(ws.emails, a.login);
      if (a.twoFactor === 'none') {
        const escalate = breached.length > 0 && a.importance !== 'standard';
        recommendations.push({
          id: `acct:${a.id}:2fa-missing`,
          kind: 'finding',
          category: 'accounts',
          severity: escalate ? 'critical' : bySeverity(a.importance, { critical: 'high', high: 'medium', standard: 'low' }),
          title: `Turn on two-step verification for ${a.service}`,
          summary: escalate
            ? `${a.service} has no second factor and its login email appears in a breach that exposed passwords.`
            : `Right now a stolen password is all it takes to sign in to ${a.service}.`,
          explanation:
            'Passwords leak through breaches, phishing and reuse. A second factor means a leaked password alone is not enough to get in. Prefer a passkey or authenticator app; SMS is still far better than nothing.',
          evidence: {
            source: 'user-reported',
            detail: escalate
              ? `You reported no two-step verification. The login email for this account is listed in ${breached.map((b) => b.name).join(', ')} (breach data reported by a third-party provider).`
              : 'You reported that two-step verification is not enabled.',
          },
          confidence: 'high',
          action: {
            label: 'Plan two-step verification',
            steps: [
              `Open ${a.service} › Security or Sign-in settings.`,
              'Choose a passkey or authenticator app if offered; otherwise SMS.',
              'Save the backup codes in your password manager.',
              'Update the account in SENTINEL.',
            ],
            route: { pathname: '/tools/two-factor', params: { account: a.id } },
          },
          entity,
          controlIds: [tfId],
        });
      } else if ((a.twoFactor === 'sms' || a.twoFactor === 'email') && a.importance !== 'standard') {
        recommendations.push({
          id: `acct:${a.id}:2fa-weak`,
          kind: 'finding',
          category: 'accounts',
          severity: a.importance === 'critical' ? 'medium' : 'low',
          title: `Upgrade ${a.service} from ${twoFactorInfo[a.twoFactor].short} codes`,
          summary: `${twoFactorInfo[a.twoFactor].short} codes can be intercepted. A passkey or authenticator app is stronger.`,
          explanation:
            a.twoFactor === 'sms'
              ? 'SIM-swap attackers persuade a carrier to move your number to their SIM and then receive your codes. Authenticator apps and passkeys are not tied to your phone number.'
              : 'Email codes are only as secure as the inbox that receives them. If that inbox is compromised, so is this account.',
          evidence: { source: 'user-reported', detail: `You reported ${twoFactorInfo[a.twoFactor].label} as the strongest method.` },
          confidence: 'high',
          action: {
            label: 'Upgrade method',
            steps: [
              `In ${a.service} security settings, add a passkey or authenticator app.`,
              'Remove SMS as a sign-in method if the service allows it, keeping it only for recovery if needed.',
              'Update the account in SENTINEL.',
            ],
            route: { pathname: '/tools/two-factor', params: { account: a.id } },
          },
          entity,
          controlIds: [tfId],
        });
      }

      // — Unique password / password manager —
      const pmId = `acct:${a.id}:password`;
      if (a.passwordManager === 'unknown') {
        unknowns.push('password storage');
        controls.push({ id: pmId, category: 'accounts', label: 'Unique, managed password', entity: a.service, earned: 0, possible: 0, status: 'unknown', evidence: 'unavailable' });
      } else {
        const pass = a.passwordManager === 'yes';
        controls.push({ id: pmId, category: 'accounts', label: 'Unique, managed password', entity: a.service, earned: pass ? 3 * w : 0, possible: 3 * w, status: pass ? 'pass' : 'fail', evidence: 'user-reported' });
        if (!pass) {
          recommendations.push({
            id: `acct:${a.id}:password`,
            kind: 'finding',
            category: 'accounts',
            severity: bySeverity(a.importance, { critical: 'high', high: 'medium', standard: 'low' }),
            title: `Give ${a.service} a unique, stored password`,
            summary: 'Reused or memorised passwords are the most common way accounts are taken over.',
            explanation:
              'When any site you use is breached, attackers try the leaked email and password on other services ("credential stuffing"). A password manager makes every password unique without you having to remember them.',
            evidence: { source: 'user-reported', detail: 'You reported that this password is not unique or not stored in a password manager.' },
            confidence: 'high',
            action: {
              label: 'Generate a passphrase',
              steps: [
                'Set up a password manager (iCloud Passwords is built in to iPhone).',
                `Change the ${a.service} password to a newly generated one.`,
                'Update the account in SENTINEL.',
              ],
              route: '/tools/passphrase',
            },
            entity,
            controlIds: [pmId],
          });
        }
      }

      // — Recovery options —
      const recId = `acct:${a.id}:recovery`;
      if (a.recovery === 'unknown') {
        unknowns.push('recovery options');
        controls.push({ id: recId, category: 'accounts', label: 'Recovery options current', entity: a.service, earned: 0, possible: 0, status: 'unknown', evidence: 'unavailable' });
      } else {
        const pass = a.recovery === 'yes';
        controls.push({ id: recId, category: 'accounts', label: 'Recovery options current', entity: a.service, earned: pass ? 2 * w : 0, possible: 2 * w, status: pass ? 'pass' : 'fail', evidence: 'user-reported' });
        if (!pass) {
          recommendations.push({
            id: `acct:${a.id}:recovery`,
            kind: 'finding',
            category: 'accounts',
            severity: a.importance === 'critical' ? 'medium' : 'low',
            title: `Update recovery options for ${a.service}`,
            summary: 'Outdated recovery details can lock you out — or let someone else in.',
            explanation:
              'If you lose your phone or forget your password, recovery email, phone and backup codes are how you get back in. An old phone number may now belong to someone else.',
            evidence: { source: 'user-reported', detail: 'You reported recovery options are missing or out of date.' },
            confidence: 'high',
            action: {
              label: 'Open account',
              steps: [
                `Open ${a.service} › Security › Recovery.`,
                'Confirm the recovery email and phone are yours and current.',
                'Generate and store backup codes if offered.',
              ],
              route,
            },
            entity,
            controlIds: [recId],
          });
        }
      }

      // — Periodic review (only meaningful for important accounts) —
      // No recorded review is *unknown*, not a failure: the person may well
      // have reviewed it before adding it to SENTINEL.
      if (a.importance !== 'standard') {
        const reviewId = `acct:${a.id}:review`;
        const age = daysSince(a.lastReviewedAt);
        if (age === null) {
          controls.push({ id: reviewId, category: 'accounts', label: 'Reviewed in the last year', entity: a.service, earned: 0, possible: 0, status: 'unknown', evidence: 'unavailable' });
        } else {
          const fresh = age <= 365;
          controls.push({ id: reviewId, category: 'accounts', label: 'Reviewed in the last year', entity: a.service, earned: fresh ? w : 0, possible: w, status: fresh ? 'pass' : 'fail', evidence: 'user-reported' });
          if (!fresh) {
            recommendations.push({
              id: `acct:${a.id}:review`,
              kind: 'finding',
              category: 'accounts',
              severity: 'low',
              title: `Review ${a.service} sign-in activity`,
              summary: `Last reviewed ${age} days ago.`,
              explanation:
                'A yearly look at signed-in devices, connected apps and recent activity catches forgotten sessions and unauthorised access early.',
              evidence: { source: 'user-reported', detail: `Last review recorded ${age} days ago.` },
              confidence: 'high',
              action: {
                label: 'Mark as reviewed',
                steps: [
                  'Review signed-in devices and sign out unknown ones.',
                  'Remove connected apps you no longer use.',
                  'Check recent security activity for anything unfamiliar.',
                ],
                route,
              },
              entity,
              controlIds: [reviewId],
            });
          }
        }
      }

      if (unknowns.length) {
        recommendations.push({
          id: `gap:acct:${a.id}`,
          kind: 'gap',
          category: 'accounts',
          severity: 'info',
          title: `Finish assessing ${a.service}`,
          summary: `Unknown: ${unknowns.join(', ')}.`,
          explanation: 'Unanswered items are excluded from your score rather than guessed. Answering them gives a complete picture.',
          evidence: { source: 'unavailable', detail: `${unknowns.length} item${unknowns.length === 1 ? '' : 's'} marked "Not sure".` },
          confidence: 'high',
          action: { label: 'Update account', steps: [], route: { pathname: '/account-form', params: { id: a.id } } },
          entity,
          controlIds: [],
        });
      }
    }
    void now;
    return { controls, recommendations };
  },
};

export type { Recommendation };
