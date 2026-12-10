/**
 * SENTINEL security intelligence engine.
 *
 * Scoring model (also shown in-app on the "How your score works" screen):
 *
 *  1. Each check module turns workspace data into *controls* — individual
 *     security practices, each worth a number of points. Account controls are
 *     multiplied by the account's importance (critical ×3, high ×2,
 *     standard ×1) so protecting your email matters more than a shopping site.
 *  2. A control the user has not answered ("Not sure") is worth 0 of 0 points:
 *     it neither helps nor hurts the score, but lowers *coverage*.
 *  3. Category score = earned ÷ possible points within that category.
 *  4. Overall score = weighted mean of the category scores that have data:
 *     Accounts 35 %, Devices 25 %, Breach exposure 20 %, Privacy & preparedness 20 %.
 *     Categories without data are left out and their weight is redistributed.
 *  5. Nothing else moves the score: not lessons completed, not time spent in
 *     the app, not streaks.
 */
import type { WorkspaceData } from '@/store/types';

import { accountsCheck } from './checks/accounts';
import { devicesCheck } from './checks/devices';
import { exposureCheck } from './checks/exposure';
import { privacyCheck } from './checks/privacy';
import type {
  Assessment,
  Band,
  CategoryId,
  CategoryResult,
  Control,
  Recommendation,
  SecurityCheck,
  Severity,
} from './types';

export * from './types';

export const CATEGORY_META: Record<CategoryId, { label: string; short: string; weight: number; icon: string }> = {
  accounts: { label: 'Account protection', short: 'Accounts', weight: 35, icon: 'person.crop.circle.badge.checkmark' },
  devices: { label: 'Device security', short: 'Devices', weight: 25, icon: 'iphone' },
  exposure: { label: 'Breach exposure', short: 'Exposure', weight: 20, icon: 'exclamationmark.shield' },
  privacy: { label: 'Privacy & preparedness', short: 'Privacy', weight: 20, icon: 'hand.raised' },
};

export const CATEGORY_ORDER: CategoryId[] = ['accounts', 'devices', 'exposure', 'privacy'];

/** Registered checks. Add a module here to extend the engine. */
export const CHECKS: SecurityCheck[] = [accountsCheck, devicesCheck, exposureCheck, privacyCheck];

export const SEVERITY_RANK: Record<Severity, number> = { critical: 4, high: 3, medium: 2, low: 1, info: 0 };
const CONFIDENCE_RANK = { high: 2, medium: 1, low: 0 } as const;

/** Below these, the score is labelled an early estimate instead of a band. */
export const MIN_ASSESSED = 8;
export const MIN_COVERAGE = 0.3;

export function bandFor(score: number | null): Band {
  if (score === null) return { id: 'none', label: 'Not assessed' };
  if (score >= 85) return { id: 'strong', label: 'Strong' };
  if (score >= 70) return { id: 'good', label: 'Good' };
  if (score >= 45) return { id: 'fair', label: 'Fair' };
  return { id: 'attention', label: 'Needs attention' };
}

function scoreCategories(controls: Control[]): CategoryResult[] {
  return CATEGORY_ORDER.map((id) => {
    const mine = controls.filter((c) => c.category === id && c.status !== 'na');
    const earned = mine.reduce((s, c) => s + c.earned, 0);
    const possible = mine.reduce((s, c) => s + c.possible, 0);
    const assessed = mine.filter((c) => c.status !== 'unknown').length;
    return {
      id,
      label: CATEGORY_META[id].label,
      weight: CATEGORY_META[id].weight,
      score: possible > 0 ? (earned / possible) * 100 : null,
      earned,
      possible,
      assessed,
      total: mine.length,
    };
  });
}

function overall(categories: CategoryResult[]): number | null {
  const scored = categories.filter((c) => c.score !== null);
  if (!scored.length) return null;
  const totalWeight = scored.reduce((s, c) => s + c.weight, 0);
  return scored.reduce((s, c) => s + (c.score as number) * c.weight, 0) / totalWeight;
}

/** Points the overall score would gain if the given controls were fully earned. */
function estimateImpact(controlIds: string[], controls: Control[], categories: CategoryResult[]): number {
  if (!controlIds.length) return 0;
  const byId = new Map(controls.map((c) => [c.id, c]));
  const scored = categories.filter((c) => c.score !== null);
  const totalWeight = scored.reduce((s, c) => s + c.weight, 0);
  let gain = 0;
  for (const id of controlIds) {
    const c = byId.get(id);
    if (!c || c.possible === 0) continue;
    const cat = categories.find((k) => k.id === c.category);
    if (!cat || !cat.possible || !totalWeight) continue;
    gain += ((c.possible - c.earned) / cat.possible) * 100 * (cat.weight / totalWeight);
  }
  return Math.round(gain * 10) / 10;
}

export function assess(ws: WorkspaceData, now = Date.now()): Assessment {
  const controls: Control[] = [];
  const raw: Omit<Recommendation, 'impact' | 'status'>[] = [];
  for (const check of CHECKS) {
    const result = check.run({ ws, now });
    controls.push(...result.controls);
    raw.push(...result.recommendations);
  }

  const categories = scoreCategories(controls);
  const scoreRaw = overall(categories);
  const score = scoreRaw === null ? null : Math.round(scoreRaw);
  const applicable = controls.filter((c) => c.status !== 'na');
  const coverage = applicable.length ? applicable.filter((c) => c.status !== 'unknown').length / applicable.length : 0;

  const recommendations: Recommendation[] = raw.map((r) => {
    const override = ws.overrides[r.id];
    let status: Recommendation['status'] = 'open';
    if (override?.status === 'dismissed') status = 'dismissed';
    else if (override?.status === 'snoozed' && override.until && Date.parse(override.until) > now) status = 'snoozed';
    return { ...r, impact: estimateImpact(r.controlIds, controls, categories), status };
  });

  recommendations.sort(
    (a, b) =>
      SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] ||
      (a.kind === b.kind ? 0 : a.kind === 'finding' ? -1 : 1) ||
      CONFIDENCE_RANK[b.confidence] - CONFIDENCE_RANK[a.confidence] ||
      b.impact - a.impact ||
      a.title.localeCompare(b.title),
  );

  const open = recommendations.filter((r) => r.status === 'open');
  const assessedCount = applicable.filter((c) => c.status !== 'unknown').length;
  const scoredCategories = categories.filter((c) => c.score !== null).length;
  const preliminary = score !== null && (assessedCount < MIN_ASSESSED || coverage < MIN_COVERAGE || scoredCategories < 2);
  const band = bandFor(score);
  return {
    score,
    band: preliminary ? { id: 'none', label: 'Early estimate' } : band,
    coverage,
    preliminary,
    categories,
    controls,
    recommendations,
    open,
    findings: open.filter((r) => r.kind === 'finding'),
    gaps: open.filter((r) => r.kind === 'gap'),
  };
}
