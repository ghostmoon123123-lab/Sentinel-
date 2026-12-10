import type { WorkspaceData } from '@/store/types';

import type { Assessment } from './types';

/** Plain-language posture summary for the dashboard. Never overstates. */
export function postureSummary(a: Assessment, ws: WorkspaceData): { headline: string; detail: string } {
  const critical = a.findings.filter((f) => f.severity === 'critical').length;
  const high = a.findings.filter((f) => f.severity === 'high').length;
  const parts: string[] = [];
  if (ws.accounts.length) parts.push(`${ws.accounts.length} account${ws.accounts.length === 1 ? '' : 's'}`);
  if (ws.devices.length) parts.push(`${ws.devices.length} device${ws.devices.length === 1 ? '' : 's'}`);
  if (ws.emails.length) parts.push(`${ws.emails.length} monitored email${ws.emails.length === 1 ? '' : 's'}`);
  const answered = Object.values(ws.checklists).reduce((s, l) => s + Object.keys(l).length, 0);
  if (answered) parts.push(`${answered} checklist answer${answered === 1 ? '' : 's'}`);
  const basis = parts.length ? `Based on ${parts.join(', ')}.` : '';

  if (a.score === null) {
    return {
      headline: 'Let’s build your security picture',
      detail: 'Add an account, a device or run a breach check. SENTINEL only scores what it knows — nothing is guessed.',
    };
  }
  let headline: string;
  if (a.preliminary && !critical && !high)
    headline = a.findings.length ? 'Early estimate — a few things to fix' : 'Early estimate — add more to confirm it';
  else if (critical) headline = `${critical} critical issue${critical === 1 ? '' : 's'} need${critical === 1 ? 's' : ''} attention`;
  else if (high) headline = `${high} important improvement${high === 1 ? '' : 's'} available`;
  else if (a.findings.length) headline = 'Solid foundations, a few improvements left';
  else if (a.coverage < 0.6) headline = 'No issues found in what you’ve assessed so far';
  else headline = 'Strong posture across everything assessed';
  const cov = `${Math.round(a.coverage * 100)}% of applicable checks answered.`;
  return { headline, detail: [basis, cov].filter(Boolean).join(' ') };
}
