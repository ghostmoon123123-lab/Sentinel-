/**
 * Sentinel Intelligence client.
 *
 * AI answers come only from SENTINEL's backend (which holds the Anthropic
 * key). The summary sent with a question is built here, minimised, and shown
 * to the user before anything is shared.
 */
import { accountCategories, deviceControls, importanceInfo, twoFactorInfo } from '@/data/catalog';
import { checklists } from '@/data/checklists';
import type { Assessment } from '@/engine';
import { maskEmail } from '@/lib/validation';
import type { WorkspaceData } from '@/store/types';

import { fetchApi } from './http';

export type ChatTurn = { role: 'user' | 'assistant'; content: string };

/**
 * A plain-text summary of the user's posture for the assistant.
 * Excludes: notes, login names, full email addresses, device names.
 */
export function buildSecuritySummary(ws: WorkspaceData, a: Assessment): string {
  const lines: string[] = [];
  lines.push(`Overall score: ${a.score === null ? 'not assessed' : Math.round(a.score)}/100 (${a.band.label}); coverage ${Math.round(a.coverage * 100)}% of checks answered.`);
  lines.push('Category scores: ' + a.categories.map((c) => `${c.label} ${c.score === null ? 'no data' : Math.round(c.score)}`).join('; ') + '.');

  if (ws.accounts.length) {
    lines.push(`\nAccounts (${ws.accounts.length}, user-reported):`);
    for (const acc of ws.accounts.slice(0, 40)) {
      lines.push(
        `- ${acc.service} [${accountCategories[acc.category]?.label ?? acc.category}, ${importanceInfo[acc.importance].label}]: 2FA ${twoFactorInfo[acc.twoFactor].label}; unique password in manager: ${acc.passwordManager}; recovery set up: ${acc.recovery}.`,
      );
    }
  } else lines.push('\nAccounts: none entered yet.');

  if (ws.devices.length) {
    lines.push(`\nDevices (${ws.devices.length}):`);
    ws.devices.slice(0, 15).forEach((d, i) => {
      const controls = Object.entries(d.controls)
        .map(([k, v]) => `${deviceControls[k as keyof typeof deviceControls]?.label ?? k}: ${v?.value}`)
        .join('; ');
      lines.push(`- Device ${i + 1}: ${d.kind}, ${d.platform}${d.osVersion ? ` ${d.osVersion}` : ''}${d.isThisDevice ? ' (this iPhone)' : ''}. ${controls || 'No checklist answers yet.'}`);
    });
    if (ws.deviceProbe) {
      const p = ws.deviceProbe;
      lines.push(
        `  Verified by app on this device: passcode/biometrics ${p.enrolledLevel === undefined ? 'unknown' : p.enrolledLevel > 0 ? 'set' : 'NOT set'}; OS ${p.osVersion ?? 'unknown'}${p.latestOsVersion ? `, latest available ${p.latestOsVersion}` : ', latest version unknown'}.`,
      );
    }
  } else lines.push('\nDevices: none entered yet.');

  if (ws.emails.length) {
    lines.push('\nMonitored emails (breach lookups by the app):');
    for (const e of ws.emails) {
      const status = e.breaches === undefined ? 'never checked' : e.breaches === null ? 'no known breaches' : `${e.breaches.length} breach(es): ${e.breaches.slice(0, 8).map((b) => `${b.name}${b.date ? ` (${b.date.slice(0, 4)})` : ''}${e.addressed[b.name] ? ' – addressed' : ''}`).join(', ')}`;
      lines.push(`- ${maskEmail(e.email)}: ${status}.`);
    }
  }

  const answered = Object.entries(ws.checklists)
    .map(([id, ans]) => `${checklists[id as keyof typeof checklists]?.title ?? id}: ${Object.values(ans).filter((x) => x.value === 'yes').length}/${checklists[id as keyof typeof checklists]?.items.length ?? 0} done`)
    .join('; ');
  lines.push(`\nChecklists (user-reported): ${answered || 'none answered'}.`);

  if (a.open.length) {
    lines.push('\nTop open recommendations from the SENTINEL engine:');
    for (const r of a.open.slice(0, 8)) lines.push(`- [${r.severity}] ${r.title} (evidence: ${r.evidence.source})`);
  }
  return lines.join('\n');
}

export async function askSentinelAI(messages: ChatTurn[], summary?: string) {
  return fetchApi<{ reply: string; model: string; truncated: boolean }>('/api/assistant', {
    method: 'POST',
    body: JSON.stringify({ messages, summary }),
    timeoutMs: 90_000,
  });
}
