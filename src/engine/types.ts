import type { Href } from 'expo-router';

import type { WorkspaceData } from '@/store/types';

export type CategoryId = 'accounts' | 'devices' | 'exposure' | 'privacy';

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

/**
 * Where a piece of evidence came from.
 *  - verified:      SENTINEL measured it itself, or a named provider returned it.
 *  - user-reported: The user told us (checklists, account settings).
 *  - estimated:     Derived or heuristic; could be wrong.
 *  - unavailable:   We could not determine it.
 */
export type EvidenceSource = 'verified' | 'user-reported' | 'estimated' | 'unavailable';

export type Confidence = 'high' | 'medium' | 'low';

export type ControlStatus = 'pass' | 'partial' | 'fail' | 'unknown' | 'na';

/** A single scored security practice. Unknown controls carry no points but count against coverage. */
export type Control = {
  id: string;
  category: CategoryId;
  label: string;
  entity?: string;
  earned: number;
  possible: number;
  status: ControlStatus;
  evidence: EvidenceSource;
};

export type EntityRef = { type: 'account' | 'device' | 'email' | 'checklist' | 'workspace'; id: string; label: string };

export type Recommendation = {
  /** Stable id: the same underlying issue always yields the same id. */
  id: string;
  /** finding = a security weakness; gap = missing information that limits the assessment. */
  kind: 'finding' | 'gap';
  category: CategoryId;
  severity: Severity;
  title: string;
  summary: string;
  /** Why it matters. */
  explanation: string;
  evidence: { source: EvidenceSource; detail: string };
  confidence: Confidence;
  action: { label: string; steps: string[]; route?: Href; url?: string };
  entity?: EntityRef;
  /** Control ids that resolve when this is fixed (used for score impact). */
  controlIds: string[];
  /** Estimated overall score points gained if resolved. Filled in by the engine. */
  impact: number;
  status: 'open' | 'dismissed' | 'snoozed';
};

export type CheckResult = { controls: Control[]; recommendations: Omit<Recommendation, 'impact' | 'status'>[] };

export type CheckContext = {
  ws: WorkspaceData;
  now: number;
};

/** A security check module. New checks register in engine/index.ts. */
export type SecurityCheck = {
  id: string;
  category: CategoryId;
  run(ctx: CheckContext): CheckResult;
};

export type CategoryResult = {
  id: CategoryId;
  label: string;
  weight: number;
  score: number | null;
  earned: number;
  possible: number;
  assessed: number;
  total: number;
};

export type Band = { id: 'none' | 'attention' | 'fair' | 'good' | 'strong'; label: string };

export type Assessment = {
  score: number | null;
  band: Band;
  /** Share of applicable controls that have an answer (0–1). */
  coverage: number;
  /**
   * True when the score rests on too little evidence to mean much (few
   * answered checks, low coverage or a single category). The number is still
   * shown, but labelled as an early estimate rather than a band.
   */
  preliminary: boolean;
  categories: CategoryResult[];
  controls: Control[];
  recommendations: Recommendation[];
  open: Recommendation[];
  findings: Recommendation[];
  gaps: Recommendation[];
};
