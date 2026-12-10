import * as WebBrowser from 'expo-web-browser';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AnswerButtons, Button, Callout, Card, EmptyState, Icon, Meter, Pill, Row, Screen, Section, Text, iconFor, severityStyle } from '@/components/ui';
import { checklists } from '@/data/checklists';
import { shortDate } from '@/lib/dates';
import { useSentinel, useWorkspace } from '@/store';
import type { ChecklistId } from '@/store/types';
import { space, useColors } from '@/theme';

const ANSWERS = [
  { value: 'yes' as const, label: 'Done', tone: 'success' as const },
  { value: 'no' as const, label: 'Not yet', tone: 'danger' as const },
  { value: 'na' as const, label: 'Doesn’t apply', tone: 'neutral' as const },
];

export default function ChecklistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const ws = useWorkspace();
  const setAnswer = useSentinel((s) => s.setChecklistAnswer);
  const [open, setOpen] = useState<string | null>(null);
  const list = checklists[id as ChecklistId];

  if (!list) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Checklist' }} />
        <EmptyState icon="checklist" title="Checklist not found" message="This checklist may have been removed in an update." />
      </Screen>
    );
  }

  const answers = ws.checklists[list.id] ?? {};
  const answered = list.items.filter((i) => answers[i.id]).length;
  const applicable = list.items.filter((i) => answers[i.id] && answers[i.id].value !== 'na');
  const possible = applicable.reduce((s, i) => s + i.weight, 0);
  const earned = applicable.filter((i) => answers[i.id].value === 'yes').reduce((s, i) => s + i.weight, 0);
  const pct = possible ? Math.round((earned / possible) * 100) : null;

  return (
    <Screen>
      <Stack.Screen options={{ title: list.title, headerLargeTitleEnabled: false }} />
      <Card style={{ marginTop: space.md, gap: space.sm }}>
        <Row gap={space.md}>
          <Icon name={iconFor(list.icon)} size={26} color={colors.accent} />
          <View style={{ flex: 1 }}>
            <Text variant="headline">{list.title}</Text>
            <Text variant="footnote" tone="textSecondary">
              {list.subtitle}
            </Text>
          </View>
        </Row>
        <Row style={{ marginTop: space.sm }}>
          <Text variant="footnote" tone="textSecondary" style={{ flex: 1 }}>
            {answered} of {list.items.length} answered
          </Text>
          <Text variant="footnote" weight="600" tabular>
            {pct === null ? 'Not assessed' : `${pct}% in place`}
          </Text>
        </Row>
        <Meter value={pct === null ? null : pct / 100} />
      </Card>

      <Callout icon="hand" title="You confirm these yourself">
        SENTINEL can’t read other apps’ settings or your accounts, so each item is a manual check. Answers are stored only on this device and count as “user-reported” evidence.
      </Callout>

      <Section title="Checklist">
        <View style={{ gap: space.md }}>
          {list.items.map((item) => {
            const a = answers[item.id];
            const expanded = open === item.id || (!a && open === null && item.id === list.items.find((i) => !answers[i.id])?.id);
            const sev = severityStyle(colors, item.severity);
            return (
              <Card key={item.id}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  accessibilityLabel={`${item.title}. ${a ? ANSWERS.find((x) => x.value === a.value)?.label : 'Not answered'}`}
                  onPress={() => setOpen(expanded ? '' : item.id)}
                >
                  <Row align="flex-start" gap={space.sm}>
                    <Icon
                      name={a?.value === 'yes' ? 'check.circle' : a?.value === 'no' ? 'warning' : a?.value === 'na' ? 'minus' : 'circle'}
                      size={18}
                      color={a?.value === 'yes' ? colors.success : a?.value === 'no' ? colors.warning : colors.textTertiary}
                      style={{ marginTop: 2 }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text variant="headline">{item.title}</Text>
                      {a && (
                        <Text variant="caption" tone="textSecondary" style={{ marginTop: 2 }}>
                          {ANSWERS.find((x) => x.value === a.value)?.label} · {shortDate(a.answeredAt)}
                        </Text>
                      )}
                    </View>
                    <Icon name="chevron.right" size={13} color={colors.textTertiary} style={{ marginTop: 4, transform: [{ rotate: expanded ? '90deg' : '0deg' }] }} />
                  </Row>
                </Pressable>
                {expanded && (
                  <View style={{ marginTop: space.md, gap: space.md }}>
                    <Text variant="subhead" tone="textSecondary">
                      {item.why}
                    </Text>
                    <View style={{ gap: space.xs }}>
                      <Text variant="overline" tone="textSecondary" uppercase>
                        How
                      </Text>
                      {item.how.map((step, i) => (
                        <Row key={step} align="flex-start" gap={space.sm}>
                          <Text variant="subhead" tone="textTertiary" tabular style={{ width: 18 }}>
                            {i + 1}.
                          </Text>
                          <Text variant="subhead" style={{ flex: 1 }}>
                            {step}
                          </Text>
                        </Row>
                      ))}
                    </View>
                    {item.link && <Button size="small" variant="tinted" icon="external" label={item.link.label} onPress={() => WebBrowser.openBrowserAsync(item.link!.url)} style={{ alignSelf: 'flex-start' }} />}
                    <Row gap={space.xs}>
                      <Text variant="caption" tone="textTertiary">
                        If not done:
                      </Text>
                      <Pill label={sev.label} fg={sev.fg} bg={sev.bg} icon={sev.icon} />
                    </Row>
                  </View>
                )}
                <View style={{ marginTop: space.md }}>
                  <AnswerButtons
                    value={a?.value}
                    options={ANSWERS}
                    onChange={(v) => {
                      setAnswer(list.id, item.id, v);
                      if (v) setOpen(null);
                    }}
                  />
                </View>
              </Card>
            );
          })}
        </View>
      </Section>
    </Screen>
  );
}
