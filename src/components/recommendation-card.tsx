import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { CATEGORY_META } from '@/engine';
import type { Recommendation } from '@/engine/types';
import { space, useColors } from '@/theme';

import { Card, EvidenceBadge, Icon, Row, SeverityBadge, Text, severityStyle } from './ui';

export function RecommendationCard({ rec, compact }: { rec: Recommendation; compact?: boolean }) {
  const router = useRouter();
  const colors = useColors();
  const sev = severityStyle(colors, rec.severity);
  return (
    <Card
      onPress={() => router.push({ pathname: '/recommendation/[id]', params: { id: rec.id } })}
      accessibilityLabel={`${sev.label} priority. ${rec.title}. ${rec.summary}`}
      style={{ marginBottom: space.sm }}
    >
      <Row align="flex-start" gap={space.md}>
        <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: rec.kind === 'gap' ? colors.fillStrong : sev.fg }} />
        <View style={{ flex: 1, gap: space.xs }}>
          <Row gap={space.xs} style={{ flexWrap: 'wrap' }}>
            <SeverityBadge severity={rec.severity} />
            {!compact && <EvidenceBadge source={rec.evidence.source} />}
            <Text variant="caption" tone="textTertiary" style={{ marginLeft: 2 }}>
              {CATEGORY_META[rec.category].short}
            </Text>
          </Row>
          <Text variant="headline">{rec.title}</Text>
          <Text variant="footnote" tone="textSecondary" numberOfLines={compact ? 2 : 3}>
            {rec.summary}
          </Text>
          {rec.impact >= 0.5 && (
            <Text variant="caption" tone="accent" weight="600">
              Up to +{rec.impact >= 10 ? Math.round(rec.impact) : rec.impact.toFixed(1)} points
            </Text>
          )}
        </View>
        <Icon name="chevron.right" size={13} color={colors.textTertiary} weight="semibold" style={{ alignSelf: 'center' }} />
      </Row>
    </Card>
  );
}
