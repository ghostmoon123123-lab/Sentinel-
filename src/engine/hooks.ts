import { useEffect, useMemo } from 'react';

import { useSentinel, useWorkspace } from '@/store';

import { assess } from './index';
import { snapshotChanged, snapshotOf } from './history';
import type { Assessment } from './types';

/** Memoised assessment of the active workspace. */
export function useAssessment(): Assessment {
  const ws = useWorkspace();
  return useMemo(() => assess(ws), [ws]);
}

const COALESCE_MS = 10 * 60 * 1000;

/**
 * Records a score snapshot whenever the security-relevant state changes.
 * Edits made within ten minutes of each other are merged into one entry so
 * the timeline reflects sessions of work rather than individual taps.
 */
export function useScoreTracker() {
  const hydrated = useSentinel((s) => s.hydrated);
  const onboarded = useSentinel((s) => Boolean(s.profile.onboardedAt));
  const ws = useWorkspace();
  const record = useSentinel((s) => s.recordSnapshot);

  useEffect(() => {
    if (!hydrated || !onboarded) return;
    const t = setTimeout(() => {
      const snap = snapshotOf(assess(ws));
      const last = ws.history[ws.history.length - 1];
      if (!snapshotChanged(last, snap)) return;
      const prev = ws.history[ws.history.length - 2];
      const recent = last && Date.now() - Date.parse(last.at) < COALESCE_MS;
      // Merging must not erase the baseline: only coalesce into an entry that itself followed another.
      record(snap, Boolean(recent && prev));
    }, 1200);
    return () => clearTimeout(t);
  }, [ws, hydrated, onboarded, record]);
}
