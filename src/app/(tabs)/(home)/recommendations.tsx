import { Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { RecommendationCard } from '@/components/recommendation-card';
import { Chip, EmptyState, Screen, Section, Text } from '@/components/ui';
import { CATEGORY_META, CATEGORY_ORDER } from '@/engine';
import type { CategoryId } from '@/engine/types';
import { useAssessment } from '@/engine/hooks';
import { space } from '@/theme';

type Filter = 'all' | CategoryId;

export default function RecommendationsScreen() {
  const a = useAssessment();
  const [filter, setFilter] = useState<Filter>('all');
  const match = (c: CategoryId) => filter === 'all' || filter === c;
  const findings = a.findings.filter((r) => match(r.category));
  const gaps = a.gaps.filter((r) => match(r.category));
  const parked = a.recommendations.filter((r) => r.status !== 'open' && match(r.category));

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Recommendations' }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label="All" active={filter === 'all'} onPress={() => setFilter('all')} />
        {CATEGORY_ORDER.map((c) => (
          <Chip key={c} label={CATEGORY_META[c].short} active={filter === c} onPress={() => setFilter(c)} />
        ))}
      </View>

      <Section title="Security findings" caption="Weaknesses in what you have assessed, highest priority first.">
        {findings.length ? (
          findings.map((r) => <RecommendationCard key={r.id} rec={r} />)
        ) : (
          <EmptyState icon="shield.check" title="No open findings" message="Nothing you have assessed in this category needs fixing right now." />
        )}
      </Section>

      {gaps.length > 0 && (
        <Section title="Complete your assessment" caption="Missing information. These never lower your score — they just limit what SENTINEL can tell you.">
          {gaps.map((r) => (
            <RecommendationCard key={r.id} rec={r} compact />
          ))}
        </Section>
      )}

      {parked.length > 0 && (
        <Section title="Dismissed & snoozed">
          {parked.map((r) => (
            <RecommendationCard key={r.id} rec={r} compact />
          ))}
          <Text variant="footnote" tone="textSecondary">
            Dismissing hides a recommendation from your priorities but does not change your score — the underlying control is still unmet.
          </Text>
        </Section>
      )}
    </Screen>
  );
}
