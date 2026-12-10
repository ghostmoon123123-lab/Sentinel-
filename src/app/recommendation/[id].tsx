import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { View } from 'react-native';

import {
  Button,
  Callout,
  Card,
  ConfidenceBadge,
  EVIDENCE_LABEL,
  EmptyState,
  EvidenceBadge,
  Row,
  Screen,
  Section,
  SeverityBadge,
  Text,
} from '@/components/ui';
import { CATEGORY_META } from '@/engine';
import { useAssessment } from '@/engine/hooks';
import { addDays, nowIso, shortDate } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { useSentinel, useWorkspace } from '@/store';
import { space, useColors } from '@/theme';

const SEVERITY_MEANING = {
  critical: 'Likely to lead to account or device compromise. Fix today.',
  high: 'A significant, commonly exploited weakness. Fix this week.',
  medium: 'A meaningful improvement that reduces real risk.',
  low: 'Good practice; lower immediate risk.',
  info: 'Information needed to complete your assessment.',
};

export default function RecommendationDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const a = useAssessment();
  const ws = useWorkspace();
  const setOverride = useSentinel((s) => s.setOverride);
  const addPlanItem = useSentinel((s) => s.addPlanItem);
  const rec = a.recommendations.find((r) => r.id === id);

  if (!rec) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Recommendation' }} />
        <EmptyState
          icon="check.circle"
          title="Resolved"
          message="This recommendation no longer applies — the underlying issue has been addressed or the item was removed."
          action={{ label: 'Back', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const inPlan = ws.plan.some((p) => p.recommendationId === rec.id && !p.doneAt);
  const ev = EVIDENCE_LABEL[rec.evidence.source];

  return (
    <Screen>
      <Stack.Screen options={{ title: CATEGORY_META[rec.category].short }} />
      <Row gap={space.xs} style={{ flexWrap: 'wrap', marginBottom: space.md }}>
        <SeverityBadge severity={rec.severity} />
        <EvidenceBadge source={rec.evidence.source} />
        <ConfidenceBadge confidence={rec.confidence} />
      </Row>
      <Text variant="title2" accessibilityRole="header">
        {rec.title}
      </Text>
      <Text variant="body" tone="textSecondary" style={{ marginTop: space.sm }}>
        {rec.summary}
      </Text>

      {rec.status !== 'open' && (
        <View style={{ marginTop: space.lg }}>
          <Callout tone="info" icon="archive" title={rec.status === 'dismissed' ? 'Dismissed' : 'Snoozed'}>
            {rec.status === 'dismissed'
              ? 'Hidden from your priorities. Your score still reflects the unmet control.'
              : `Hidden until ${shortDate(ws.overrides[rec.id]?.until)}.`}
          </Callout>
        </View>
      )}

      <Section title="Why it matters">
        <Text variant="body">{rec.explanation}</Text>
      </Section>

      {rec.action.steps.length > 0 && (
        <Section title="What to do">
          <Card>
            {rec.action.steps.map((s, i) => (
              <Row key={i} align="flex-start" gap={space.md} style={{ marginBottom: i < rec.action.steps.length - 1 ? space.md : 0 }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.accentWash, alignItems: 'center', justifyContent: 'center' }}>
                  <Text variant="caption" weight="700" tone="accent">
                    {i + 1}
                  </Text>
                </View>
                <Text variant="subhead" style={{ flex: 1, paddingTop: 2 }}>
                  {s}
                </Text>
              </Row>
            ))}
          </Card>
        </Section>
      )}

      <Section title="Evidence">
        <Card>
          <Text variant="subhead" weight="600">
            {ev.label}
          </Text>
          <Text variant="footnote" tone="textSecondary" style={{ marginTop: 2 }}>
            {rec.evidence.detail}
          </Text>
          <Text variant="caption" tone="textTertiary" style={{ marginTop: space.sm }}>
            {ev.detail}
          </Text>
          <View style={{ height: 1, backgroundColor: colors.separator, marginVertical: space.md }} />
          <Text variant="footnote" tone="textSecondary">
            <Text variant="footnote" weight="600">
              Severity:{' '}
            </Text>
            {SEVERITY_MEANING[rec.severity]}
          </Text>
          {rec.impact > 0 && (
            <Text variant="footnote" tone="textSecondary" style={{ marginTop: space.xs }}>
              <Text variant="footnote" weight="600">
                Score impact:{' '}
              </Text>
              resolving this adds up to {rec.impact.toFixed(1)} points to your overall score.
            </Text>
          )}
        </Card>
      </Section>

      <View style={{ gap: space.sm, marginTop: space.xxl }}>
        {rec.action.route && (
          <Button
            label={rec.action.label}
            onPress={() => router.push(rec.action.route!)}
          />
        )}
        {rec.action.url && (
          <Button label="Open link" icon="external" variant="secondary" onPress={() => WebBrowser.openBrowserAsync(rec.action.url!)} />
        )}
        {rec.kind === 'finding' && (
          <Button
            label={inPlan ? 'In your action plan' : 'Add to action plan'}
            icon={inPlan ? 'check' : 'calendar'}
            variant="tinted"
            disabled={inPlan}
            onPress={() => {
              addPlanItem(rec.title, rec.id);
              haptic.success();
            }}
          />
        )}
        {rec.status === 'open' ? (
          <Row gap={space.sm}>
            <Button
              label="Snooze 7 days"
              variant="secondary"
              size="medium"
              style={{ flex: 1 }}
              onPress={() => {
                setOverride(rec.id, { status: 'snoozed', at: nowIso(), until: addDays(nowIso(), 7) });
                router.back();
              }}
            />
            <Button
              label="Dismiss"
              variant="secondary"
              size="medium"
              style={{ flex: 1 }}
              onPress={() => {
                setOverride(rec.id, { status: 'dismissed', at: nowIso() });
                router.back();
              }}
            />
          </Row>
        ) : (
          <Button label="Restore to priorities" variant="secondary" size="medium" onPress={() => setOverride(rec.id, null)} />
        )}
      </View>
    </Screen>
  );
}
