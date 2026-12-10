import { Stack } from 'expo-router';
import { View } from 'react-native';

import { GlobalHeaderButtons } from '@/components/header-buttons';
import { Callout, Card, Icon, IconBadge, ListGroup, ListRow, Meter, Row, Screen, Section, StatTile, Text } from '@/components/ui';
import { lessons } from '@/data/lessons';
import { scenarios } from '@/data/scenarios';
import { shortDate } from '@/lib/dates';
import { useWorkspace } from '@/store';
import { space, useColors } from '@/theme';

export default function LearnScreen() {
  const colors = useColors();
  const ws = useWorkspace();
  const done = ws.learn.completedLessons;
  const results = ws.learn.scenarioResults;
  const completedCount = lessons.filter((l) => done[l.id]).length;
  const practised = Object.values(results);
  const correct = practised.reduce((s, r) => s + r.correct, 0);
  const total = practised.reduce((s, r) => s + r.total, 0);
  const next = lessons.find((l) => !done[l.id]);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Learn', headerRight: () => <GlobalHeaderButtons /> }} />

      <Row gap={space.md} style={{ marginTop: space.sm }}>
        <StatTile value={`${completedCount}/${lessons.length}`} label="Lessons completed" />
        <StatTile value={total ? `${Math.round((correct / total) * 100)}%` : '—'} label="Practice accuracy" />
        <StatTile value={`${practised.length}/${scenarios.length}`} label="Scenarios tried" />
      </Row>

      {next && (
        <Card style={{ marginTop: space.lg }}>
          <Text variant="overline" tone="textSecondary" uppercase>
            {completedCount === 0 ? 'Start here' : 'Up next'}
          </Text>
          <ListRow
            title={next.title}
            subtitle={`${next.minutes} min · ${next.summary}`}
            icon={next.icon}
            iconColor={colors.accent}
            iconBackground={colors.accentWash}
            href={{ pathname: '/learn/lesson/[id]', params: { id: next.id } }}
            last
            numberOfLines={2}
          />
        </Card>
      )}

      <Section title="Practice" caption="Realistic, harmless simulations. Nothing in them can be opened or sent.">
        <View style={{ gap: space.md }}>
          {scenarios.map((s) => {
            const r = results[s.id];
            return (
              <Card key={s.id} href={{ pathname: '/learn/scenario/[id]', params: { id: s.id } }} accessibilityLabel={`${s.title}. ${s.summary}`}>
                <Row gap={space.md} align="flex-start">
                  <IconBadge name={s.icon} color={colors.accent} background={colors.accentWash} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="headline">{s.title}</Text>
                    <Text variant="footnote" tone="textSecondary">
                      {s.summary}
                    </Text>
                    {r ? (
                      <Row gap={space.sm} style={{ marginTop: space.sm }}>
                        <Icon name={r.correct === r.total ? 'check.circle' : 'history'} size={14} color={r.correct === r.total ? colors.success : colors.textSecondary} />
                        <Text variant="caption" tone="textSecondary">
                          Last: {r.correct}/{r.total} correct · {shortDate(r.completedAt)}
                        </Text>
                      </Row>
                    ) : (
                      <Text variant="caption" tone="textTertiary" style={{ marginTop: space.sm }}>
                        {s.rounds.length} rounds · about {s.minutes} min
                      </Text>
                    )}
                  </View>
                  <Icon name="chevron.right" size={13} color={colors.textTertiary} weight="semibold" style={{ marginTop: 4 }} />
                </Row>
              </Card>
            );
          })}
        </View>
      </Section>

      <Section title="Lessons" caption={`${completedCount} of ${lessons.length} completed`}>
        <Meter value={(completedCount / lessons.length) * 100} color={colors.accent} />
        <ListGroup style={{ marginTop: space.md }}>
          {lessons.map((l, i) => (
            <ListRow
              key={l.id}
              title={l.title}
              subtitle={`${l.minutes} min · ${done[l.id] ? `Completed ${shortDate(done[l.id])}` : l.summary}`}
              icon={done[l.id] ? 'check.circle' : l.icon}
              iconColor={done[l.id] ? colors.success : colors.accent}
              iconBackground={done[l.id] ? colors.successWash : colors.accentWash}
              href={{ pathname: '/learn/lesson/[id]', params: { id: l.id } }}
              last={i === lessons.length - 1}
            />
          ))}
        </ListGroup>
      </Section>

      <Section>
        <Callout icon="info" title="Learning doesn’t change your score">
          Your security score only reflects real settings on your accounts and devices. Lessons build the habits that keep it high.
        </Callout>
      </Section>
    </Screen>
  );
}
