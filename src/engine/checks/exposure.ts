import { daysSince } from '@/lib/dates';
import { maskEmail } from '@/lib/validation';
import type { BreachRecord } from '@/store/types';

import type { CheckResult, Control, SecurityCheck, Severity } from '../types';

type Rec = CheckResult['recommendations'][number];

export const RECHECK_DAYS = 90;

export function breachExposesPasswords(b: BreachRecord): boolean {
  return b.dataClasses.some((c) => /password/i.test(c));
}

function exposesFinancial(b: BreachRecord) {
  return b.dataClasses.some((c) => /(credit card|bank account|payment|financial)/i.test(c));
}

function exposesSecurityQuestions(b: BreachRecord) {
  return b.dataClasses.some((c) => /security question/i.test(c));
}

function breachYear(b: BreachRecord): number | null {
  const m = b.date?.match(/\d{4}/);
  return m ? parseInt(m[0], 10) : null;
}

export const exposureCheck: SecurityCheck = {
  id: 'exposure',
  category: 'exposure',
  run({ ws, now }) {
    const controls: Control[] = [];
    const recommendations: Rec[] = [];
    const currentYear = new Date(now).getFullYear();

    if (ws.emails.length === 0) {
      recommendations.push({
        id: 'gap:exposure:none',
        kind: 'gap',
        category: 'exposure',
        severity: 'info',
        title: 'Check your email against known breaches',
        summary: 'Breach exposure is not assessed yet.',
        explanation:
          'SENTINEL can ask a breach-intelligence provider whether your email address appears in publicly known data breaches. Only the email address is sent — never a password.',
        evidence: { source: 'unavailable', detail: 'No monitored email addresses.' },
        confidence: 'high',
        action: { label: 'Add an email', steps: [], route: '/exposure' },
        controlIds: [],
      });
      return { controls, recommendations };
    }

    for (const e of ws.emails) {
      const masked = maskEmail(e.email);
      const entity = { type: 'email' as const, id: e.id, label: masked };
      const route = { pathname: '/exposure/email/[id]' as const, params: { id: e.id } };
      const age = daysSince(e.lastCheckedAt);

      if (e.breaches === undefined) {
        controls.push({ id: `mail:${e.id}:result`, category: 'exposure', label: 'Breach check', entity: masked, earned: 0, possible: 0, status: 'unknown', evidence: 'unavailable' });
        recommendations.push({
          id: `gap:mail:${e.id}`,
          kind: 'gap',
          category: 'exposure',
          severity: 'info',
          title: `Run a breach check for ${masked}`,
          summary: e.lastError ? `The last attempt failed: ${e.lastError}` : 'This address has not been checked yet.',
          explanation: 'Until the check runs, SENTINEL makes no assumptions about this address.',
          evidence: { source: 'unavailable', detail: 'No successful check on record.' },
          confidence: 'high',
          action: { label: 'Run check', steps: [], route },
          entity,
          controlIds: [],
        });
        continue;
      }

      if (age !== null && age > RECHECK_DAYS) {
        recommendations.push({
          id: `gap:mail:${e.id}:stale`,
          kind: 'gap',
          category: 'exposure',
          severity: 'info',
          title: `Re-check ${masked}`,
          summary: `Last checked ${age} days ago. New breaches are disclosed every week.`,
          explanation: 'Breach results are a point-in-time snapshot from the provider.',
          evidence: { source: 'verified', detail: `Last successful check ${age} days ago.` },
          confidence: 'high',
          action: { label: 'Re-check now', steps: [], route },
          entity,
          controlIds: [],
        });
      }

      if (e.breaches === null || e.breaches.length === 0) {
        controls.push({ id: `mail:${e.id}:result`, category: 'exposure', label: 'No known breaches reported', entity: masked, earned: 1, possible: 1, status: 'pass', evidence: 'verified' });
        continue;
      }

      for (const b of e.breaches) {
        const id = `breach:${e.id}:${b.name}`;
        const addressed = Boolean(e.addressed[b.name]);
        const pw = breachExposesPasswords(b);
        const fin = exposesFinancial(b);
        const sq = exposesSecurityQuestions(b);
        const weight = pw || fin ? 3 : sq ? 2 : 1;
        controls.push({
          id,
          category: 'exposure',
          label: `Responded to ${b.name} breach`,
          entity: masked,
          earned: addressed ? weight : 0,
          possible: weight,
          status: addressed ? 'pass' : 'fail',
          evidence: 'verified',
        });
        if (addressed) continue;

        const year = breachYear(b);
        const recent = year !== null && currentYear - year <= 3;
        let severity: Severity;
        let title: string;
        let explanation: string;
        let steps: string[];
        if (pw) {
          severity = recent ? 'high' : 'medium';
          title = `Change passwords exposed in the ${b.name} breach`;
          explanation =
            'This breach included passwords (sometimes hashed, sometimes not). Attackers try leaked passwords on other sites. Any account where you used the same or a similar password is at risk.';
          steps = [
            `If you still use ${b.domain ?? b.name}, change that password.`,
            'Change the password anywhere you reused it, starting with email and banking.',
            'Turn on two-step verification where possible.',
            'Mark this breach as addressed.',
          ];
        } else if (fin) {
          severity = recent ? 'high' : 'medium';
          title = `Watch for fraud after the ${b.name} breach`;
          explanation = 'Payment or financial data was exposed. Review statements and consider replacing affected cards.';
          steps = ['Review recent statements for unfamiliar charges.', 'Ask your bank to replace the affected card if it was used there.', 'Consider a credit freeze.'];
        } else if (sq) {
          severity = 'medium';
          title = `Change security questions exposed by ${b.name}`;
          explanation = 'Security question answers were exposed. Anywhere you used the same answers can be reset by an attacker.';
          steps = ['Change security answers on important accounts.', 'Use random answers stored in your password manager.'];
        } else {
          severity = 'low';
          title = `Be alert for phishing using ${b.name} breach data`;
          explanation =
            'No passwords were reported in this breach, but leaked names, emails and phone numbers are used to make scam messages more convincing.';
          steps = ['Be sceptical of messages that reference this service.', 'Never share codes or passwords in response to unexpected messages.'];
        }
        recommendations.push({
          id,
          kind: 'finding',
          category: 'exposure',
          severity,
          title,
          summary: `${masked} appears in ${b.name}${b.date ? ` (${b.date})` : ''}. Exposed: ${b.dataClasses.slice(0, 4).join(', ') || 'unspecified data'}.`,
          explanation,
          evidence: {
            source: 'verified',
            detail:
              e.lastSource === 'sample'
                ? 'Sample data in the demonstration workspace — not a real lookup.'
                : `Reported by ${e.lastSource === 'hibp' ? 'Have I Been Pwned' : 'XposedOrNot'} on ${e.lastCheckedAt?.slice(0, 10)}. Breach listings show the address was in a leaked dataset, not that your account was accessed.`,
          },
          confidence: b.verified === false ? 'medium' : 'high',
          action: { label: 'Review breach', steps, route },
          entity,
          controlIds: [id],
        });
      }
    }
    return { controls, recommendations };
  },
};
