import { nowIso } from '@/lib/dates';
import type { ScoreSnapshot } from '@/store/types';

import type { Assessment, Control } from './types';

export function snapshotOf(a: Assessment): ScoreSnapshot {
  const controls: ScoreSnapshot['controls'] = {};
  for (const c of a.controls) {
    if (c.status === 'unknown' || c.status === 'na') continue;
    controls[c.id] = [Math.round(c.earned * 100) / 100, c.possible];
  }
  const categories: ScoreSnapshot['categories'] = {};
  for (const c of a.categories) categories[c.id] = c.score === null ? null : Math.round(c.score);
  return { at: nowIso(), score: a.score, coverage: Math.round(a.coverage * 100) / 100, categories, controls };
}

/** True when the security-relevant state differs between two snapshots. */
export function snapshotChanged(prev: ScoreSnapshot | undefined, next: ScoreSnapshot): boolean {
  if (!prev) return true;
  if (prev.score !== next.score || prev.coverage !== next.coverage) return true;
  const a = prev.controls;
  const b = next.controls;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const x = a[k];
    const y = b[k];
    if (!x || !y || x[0] !== y[0] || x[1] !== y[1]) return true;
  }
  return false;
}

export type ChangeLine = { kind: 'improved' | 'regressed' | 'added' | 'removed'; text: string };

/**
 * Explain what changed between two snapshots in terms of controls, so the
 * user can see exactly why their score moved.
 */
export function explainChange(
  prev: ScoreSnapshot | undefined,
  next: ScoreSnapshot,
  labels: Map<string, Pick<Control, 'label' | 'entity'>>,
): ChangeLine[] {
  if (!prev) return [];
  const lines: ChangeLine[] = [];
  const name = (id: string) => {
    const l = labels.get(id);
    if (!l) return 'An item that has since been removed';
    return l.entity ? `${l.label} — ${l.entity}` : l.label;
  };
  const keys = new Set([...Object.keys(prev.controls), ...Object.keys(next.controls)]);
  for (const k of keys) {
    const before = prev.controls[k];
    const after = next.controls[k];
    if (before && after) {
      const rb = before[1] ? before[0] / before[1] : 0;
      const ra = after[1] ? after[0] / after[1] : 0;
      if (ra > rb + 1e-6) lines.push({ kind: 'improved', text: name(k) });
      else if (ra < rb - 1e-6) lines.push({ kind: 'regressed', text: name(k) });
    } else if (after && !before) {
      lines.push({ kind: 'added', text: name(k) });
    } else if (before && !after) {
      lines.push({ kind: 'removed', text: name(k) });
    }
  }
  const order = { improved: 0, regressed: 1, added: 2, removed: 3 };
  return lines.sort((a, b) => order[a.kind] - order[b.kind]);
}

/** Controls that went from not passing to passing across the whole history. */
export function resolvedOverTime(history: ScoreSnapshot[]): { id: string; at: string }[] {
  const out = new Map<string, string>();
  for (let i = 1; i < history.length; i++) {
    const prev = history[i - 1].controls;
    const cur = history[i].controls;
    for (const [id, [e, p]] of Object.entries(cur)) {
      const before = prev[id];
      const passNow = p > 0 && e >= p;
      const passBefore = before ? before[1] > 0 && before[0] >= before[1] : false;
      if (passNow && before && !passBefore) out.set(id, history[i].at);
      if (!passNow) out.delete(id);
    }
  }
  return [...out.entries()].map(([id, at]) => ({ id, at })).sort((a, b) => b.at.localeCompare(a.at));
}
