import { View } from 'react-native';

import type { Confidence, EvidenceSource, Severity } from '@/engine/types';
import { radius, space, useColors, type Palette } from '@/theme';

import { Icon, type IconName } from './icon';
import { Text } from './text';

export function severityStyle(colors: Palette, s: Severity): { fg: string; bg: string; label: string; icon: IconName } {
  switch (s) {
    case 'critical':
      return { fg: colors.critical, bg: colors.criticalWash, label: 'Critical', icon: 'shield.alert.fill' };
    case 'high':
      return { fg: colors.danger, bg: colors.dangerWash, label: 'High', icon: 'warning' };
    case 'medium':
      return { fg: colors.warning, bg: colors.warningWash, label: 'Medium', icon: 'warning' };
    case 'low':
      return { fg: colors.info, bg: colors.infoWash, label: 'Low', icon: 'info' };
    default:
      return { fg: colors.textSecondary, bg: colors.fill, label: 'To do', icon: 'question' };
  }
}

export function Pill({ label, fg, bg, icon }: { label: string; fg: string; bg: string; icon?: IconName }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: space.sm,
        paddingVertical: 3,
        borderRadius: radius.pill,
        backgroundColor: bg,
        alignSelf: 'flex-start',
      }}
    >
      {icon && <Icon name={icon} size={11} color={fg} weight="semibold" />}
      <Text variant="caption" weight="600" style={{ color: fg }}>
        {label}
      </Text>
    </View>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const colors = useColors();
  const s = severityStyle(colors, severity);
  return <Pill label={s.label} fg={s.fg} bg={s.bg} icon={s.icon} />;
}

export const EVIDENCE_LABEL: Record<EvidenceSource, { label: string; detail: string; icon: IconName }> = {
  verified: {
    label: 'Verified',
    detail: 'SENTINEL measured this on your device, or a named provider returned it.',
    icon: 'shield.check',
  },
  'user-reported': {
    label: 'You reported',
    detail: 'Based on your answers. SENTINEL cannot see inside other apps or accounts.',
    icon: 'person',
  },
  estimated: { label: 'Estimated', detail: 'Inferred from other data or a heuristic. Could be wrong.', icon: 'sparkles' },
  unavailable: { label: 'Unavailable', detail: 'No data yet. Nothing is assumed.', icon: 'question' },
};

export function EvidenceBadge({ source }: { source: EvidenceSource }) {
  const colors = useColors();
  const e = EVIDENCE_LABEL[source];
  const tone = {
    verified: [colors.success, colors.successWash],
    'user-reported': [colors.textSecondary, colors.fill],
    estimated: [colors.warning, colors.warningWash],
    unavailable: [colors.textTertiary, colors.fill],
  }[source];
  return <Pill label={e.label} fg={tone[0]} bg={tone[1]} icon={e.icon} />;
}

export function ConfidenceBadge({ confidence }: { confidence: Confidence }) {
  const colors = useColors();
  return <Pill label={`${confidence[0].toUpperCase()}${confidence.slice(1)} confidence`} fg={colors.textSecondary} bg={colors.fill} />;
}
