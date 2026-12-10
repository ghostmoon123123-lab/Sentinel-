import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import {
  Card,
  EmptyState,
  HistoryChart,
  Icon,
  ListGroup,
  ListRow,
  Row,
  Screen,
  Section,
  StatTile,
  Text,
  scoreColor,
} from '@/components/ui';
import { CATEGORY_META, CATEGORY_ORDER } from '@/engine';
import { explainChange, resolvedOverTime } from '@/engine/history';
import { useAssessment } from '@/engine/hooks';
import { dayKey, relativeTime, shortDate } from '@/lib/dates';
import { useWorkspace } from '@/store';
import { space, useColors } from '@/theme';

export default function ProgressScreen() {
  const colors = useColors();
  const a = useAssessment();
  const ws = useWorkspace();
  const scored = ws.history.filter((h) => h.score !== null);
  const [selected, setSelected] = useState<number | null>(null);
  const idx = selected ?? scored.length - 1;

  const labels = useMemo(() => new Map(a.controls.map((c) => [c.id, { label: c.label, entity: c.entity }])), [a.controls]);
  const changes = useMemo(() => {
    if (idx < 1) return [];
    return explainChange(scored[idx - 1], scored[idx], labels);
  }, [idx, scored, labels]);
  const resolved = useMemo(() => resolvedOverTime(ws.history).slice(0, 12), [ws.history]);
  const first = scored[0];
  const lessons = Object.keys(ws.learn.completedLessons).length;
  const scenarios = Object.values(ws.learn.scenarioResults);

  const activityLog = ws.activity;
  const grouped = useMemo(() => {
    const m = new Map<string, typeof activityLog>();
    for (const e of activityLog.slice(0, 60)) {
      const k = dayKey(e.at);
      m.set(k, [...(m.get(k) ?? []), e]);
    }
    return [...m.entries()];
  }, [activityLog]);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Progress' }} />

      <Card>
        <Text variant="overline" tone="textSecondary" uppercase>
          Overall score over time
        </Text>
        <View style={{ marginTop: space.md }}>
          {scored.length ? (
            <HistoryChart points={scored.map((h) => ({ at: h.at, value: h.score as number }))} onSelect={setSelected} />
          ) : (
            <Text variant="footnote" tone="textSecondary">
              Your score history starts once SENTINEL has something to assess.
            </Text>
          )}
        </View>
        {idx >= 1 && (
          <View style={{ marginTop: space.md, gap: space.xs }}>
            <Text variant="footnote" weight="600">
              {(() => {
                const d = (scored[idx].score ?? 0) - (scored[idx - 1].score ?? 0);
                return `What changed: ${d > 0 ? '+' : ''}${d} point${Math.abs(d) === 1 ? '' : 's'}`;
              })()}
            </Text>
            {changes.length ? (
              changes.slice(0, 8).map((c, i) => (
                <Row key={i} gap={space.sm} align="flex-start">
                  <Icon
                    name={c.kind === 'improved' ? 'up' : c.kind === 'regressed' ? 'down' : c.kind === 'added' ? 'plus' : 'minus'}
                    size={12}
                    color={c.kind === 'improved' ? colors.success : c.kind === 'regressed' ? colors.danger : colors.textTertiary}
                    weight="bold"
                    style={{ marginTop: 3 }}
                  />
                  <Text variant="footnote" tone="textSecondary" style={{ flex: 1 }}>
                    {c.kind === 'improved' ? 'Improved: ' : c.kind === 'regressed' ? 'Weakened: ' : c.kind === 'added' ? 'Newly assessed: ' : 'No longer assessed: '}
                    {c.text}
                  </Text>
                </Row>
              ))
            ) : (
              <Text variant="footnote" tone="textSecondary">
                Only assessment coverage changed.
              </Text>
            )}
          </View>
        )}
      </Card>

      <Row gap={space.sm} style={{ marginTop: space.md }}>
        <StatTile value={a.score ?? '—'} label="Current score" tone={scoreColor(colors, a.score)} />
        <StatTile
          value={first && a.score !== null && first.score !== null ? `${a.score - first.score >= 0 ? '+' : ''}${a.score - first.score}` : '—'}
          label={first ? `Since ${shortDate(first.at)}` : 'Change'}
        />
        <StatTile value={resolvedOverTime(ws.history).length} label="Issues resolved" />
      </Row>

      <Section title="By category">
        <ListGroup>
          {CATEGORY_ORDER.map((id, i) => {
            const now = a.categories.find((c) => c.id === id)?.score;
            const then = first?.categories[id];
            const d = now != null && then != null ? Math.round(now) - then : null;
            return (
              <ListRow
                key={id}
                title={CATEGORY_META[id].label}
                value={now == null ? 'Not assessed' : `${Math.round(now)}${d ? ` (${d > 0 ? '+' : ''}${d})` : ''}`}
                last={i === CATEGORY_ORDER.length - 1}
              />
            );
          })}
        </ListGroup>
      </Section>

      <Section title="Completed recommendations" caption="Security controls that went from unmet to met.">
        {resolved.length ? (
          <ListGroup>
            {resolved.map((r, i) => {
              const l = labels.get(r.id);
              return (
                <ListRow
                  key={r.id}
                  icon="check.circle"
                  iconColor={colors.success}
                  iconBackground={colors.successWash}
                  title={l ? `${l.label}` : 'Resolved item'}
                  subtitle={[l?.entity, relativeTime(r.at)].filter(Boolean).join(' · ')}
                  last={i === resolved.length - 1}
                />
              );
            })}
          </ListGroup>
        ) : (
          <EmptyState icon="check.circle" title="Nothing resolved yet" message="When you fix a recommendation, it is recorded here with the date." />
        )}
      </Section>

      <Section title="Awareness" caption="Learning is tracked separately and never changes your security score.">
        <Row gap={space.sm}>
          <StatTile value={lessons} label="Lessons completed" />
          <StatTile value={scenarios.length} label="Scenarios practised" />
          <StatTile
            value={scenarios.length ? `${Math.round((scenarios.reduce((s, r) => s + r.correct, 0) / Math.max(1, scenarios.reduce((s, r) => s + r.total, 0))) * 100)}%` : '—'}
            label="Scenario accuracy"
          />
        </Row>
      </Section>

      <Section title="Timeline">
        {grouped.length ? (
          grouped.map(([day, events]) => (
            <View key={day} style={{ marginBottom: space.md }}>
              <Text variant="footnote" tone="textSecondary" weight="600" style={{ marginBottom: space.xs, marginLeft: space.xs }}>
                {shortDate(events[0].at)}
              </Text>
              <ListGroup>
                {events.map((e, i) => (
                  <ListRow key={e.id} title={e.title} subtitle={e.detail} last={i === events.length - 1} />
                ))}
              </ListGroup>
            </View>
          ))
        ) : (
          <Text variant="footnote" tone="textSecondary">
            No activity yet.
          </Text>
        )}
      </Section>
    </Screen>
  );
}
