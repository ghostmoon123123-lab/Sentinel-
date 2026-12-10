import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { Button, Card, EmptyState, Icon, ListGroup, Row, Screen, Section, SeverityBadge, Text, TextField } from '@/components/ui';
import { useAssessment } from '@/engine/hooks';
import { relativeTime, shortDate } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { useSentinel, useWorkspace } from '@/store';
import type { PlanItem } from '@/store/types';
import { space, useColors } from '@/theme';

export default function ActionPlan() {
  const router = useRouter();
  const colors = useColors();
  const ws = useWorkspace();
  const a = useAssessment();
  const addPlanItem = useSentinel((s) => s.addPlanItem);
  const toggle = useSentinel((s) => s.togglePlanItem);
  const remove = useSentinel((s) => s.removePlanItem);
  const [draft, setDraft] = useState('');

  const open = ws.plan.filter((p) => !p.doneAt).sort((x, y) => (x.due ?? '').localeCompare(y.due ?? ''));
  const done = ws.plan.filter((p) => p.doneAt).sort((x, y) => (y.doneAt ?? '').localeCompare(x.doneAt ?? ''));
  const planned = new Set(ws.plan.map((p) => p.recommendationId).filter(Boolean));
  const suggestions = a.findings.filter((r) => !planned.has(r.id)).slice(0, 3);

  const add = () => {
    if (!draft.trim()) return;
    addPlanItem(draft);
    setDraft('');
    haptic.success();
  };

  const confirmRemove = (p: PlanItem) =>
    Alert.alert('Remove this task?', p.title, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => remove(p.id) },
    ]);

  const [now] = useState(() => Date.now());

  return (
    <Screen>
      <Row gap={space.sm} style={{ marginTop: space.md }} align="flex-end">
        <View style={{ flex: 1 }}>
          <TextField value={draft} onChangeText={setDraft} placeholder="Add a task, e.g. Freeze my credit" returnKeyType="done" onSubmitEditing={add} maxLength={160} accessibilityLabel="New task" />
        </View>
        <Button label="Add" size="medium" onPress={add} disabled={!draft.trim()} />
      </Row>

      {suggestions.length > 0 && (
        <Section title="Suggested" caption="Your highest-priority open findings.">
          <View style={{ gap: space.sm }}>
            {suggestions.map((r) => (
              <Card key={r.id} padded={false} style={{ padding: space.md }}>
                <Row gap={space.md}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <SeverityBadge severity={r.severity} />
                    <Text variant="subhead" weight="600">
                      {r.title}
                    </Text>
                  </View>
                  <Button
                    label="Add"
                    size="small"
                    variant="tinted"
                    icon="plus"
                    onPress={() => {
                      addPlanItem(r.action.label === 'Learn more' ? r.title : `${r.action.label}: ${r.entity?.label ?? r.title}`, r.id);
                      haptic.success();
                    }}
                  />
                </Row>
              </Card>
            ))}
          </View>
        </Section>
      )}

      <Section title={`To do (${open.length})`}>
        {open.length === 0 ? (
          <EmptyState icon="checklist" title="Nothing planned" message="Add your own tasks or pick from suggestions. Tasks never change your score by themselves — the change they lead to does." />
        ) : (
          <ListGroup>
            {open.map((p, i) => {
              const overdue = p.due && Date.parse(p.due) < now;
              return (
                <PlanRow
                  key={p.id}
                  item={p}
                  last={i === open.length - 1}
                  meta={p.due ? `${overdue ? 'Overdue · ' : 'Due '}${relativeTime(p.due)}` : undefined}
                  metaColor={overdue ? colors.danger : undefined}
                  onToggle={() => {
                    toggle(p.id);
                    haptic.success();
                  }}
                  onLongPress={() => confirmRemove(p)}
                  onOpen={p.recommendationId ? () => router.push({ pathname: '/recommendation/[id]', params: { id: p.recommendationId! } }) : undefined}
                />
              );
            })}
          </ListGroup>
        )}
        {open.length > 0 && (
          <Text variant="caption" tone="textTertiary" style={{ marginTop: space.sm, marginLeft: space.xs }}>
            Tap the circle to complete. Touch and hold a task to remove it.
          </Text>
        )}
      </Section>

      {done.length > 0 && (
        <Section title={`Done (${done.length})`}>
          <ListGroup>
            {done.slice(0, 20).map((p, i, arr) => (
              <PlanRow key={p.id} item={p} last={i === arr.length - 1} meta={`Completed ${shortDate(p.doneAt!)}`} onToggle={() => toggle(p.id)} onLongPress={() => confirmRemove(p)} />
            ))}
          </ListGroup>
        </Section>
      )}
    </Screen>
  );
}

function PlanRow({
  item,
  last,
  meta,
  metaColor,
  onToggle,
  onLongPress,
  onOpen,
}: {
  item: PlanItem;
  last: boolean;
  meta?: string;
  metaColor?: string;
  onToggle: () => void;
  onLongPress: () => void;
  onOpen?: () => void;
}) {
  const colors = useColors();
  const isDone = Boolean(item.doneAt);
  return (
    <Pressable onLongPress={onLongPress} onPress={onOpen} accessibilityHint="Touch and hold to remove" style={({ pressed }) => pressed && onOpen ? { backgroundColor: colors.fill } : null}>
      <Row gap={space.md} style={{ paddingLeft: space.md }}>
        <Pressable hitSlop={10} onPress={onToggle} accessibilityRole="checkbox" accessibilityState={{ checked: isDone }} accessibilityLabel={item.title}>
          <Icon name={isDone ? 'check.circle' : 'circle'} size={22} color={isDone ? colors.success : colors.textTertiary} />
        </Pressable>
        <View style={{ flex: 1, paddingVertical: space.md, paddingRight: space.md, borderBottomWidth: last ? 0 : 0.5, borderBottomColor: colors.separator }}>
          <Text variant="body" tone={isDone ? 'textSecondary' : 'text'} style={isDone ? { textDecorationLine: 'line-through' } : undefined}>
            {item.title}
          </Text>
          {meta && (
            <Text variant="caption" style={{ color: metaColor ?? colors.textSecondary, marginTop: 2 }}>
              {meta}
            </Text>
          )}
        </View>
        {onOpen && <Icon name="chevron.right" size={13} color={colors.textTertiary} style={{ marginRight: space.md }} />}
      </Row>
    </Pressable>
  );
}
