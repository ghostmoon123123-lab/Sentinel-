import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { ArtifactView } from '@/components/learn/artifact';
import { Button, Callout, Card, EmptyState, Icon, Meter, Row, Screen, Section, Text } from '@/components/ui';
import { scenarioById } from '@/data/scenarios';
import { haptic } from '@/lib/haptics';
import { useSentinel } from '@/store';
import { radius, space, useColors } from '@/theme';

export default function ScenarioScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const scenario = scenarioById(id);
  const recordScenario = useSentinel((s) => s.recordScenario);
  const [step, setStep] = useState(-1); // -1 intro, rounds.length = summary
  const [picks, setPicks] = useState<number[]>([]);

  if (!scenario) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Practice' }} />
        <EmptyState icon="message.alert" title="Scenario not found" message="This scenario may have been removed in an update." />
      </Screen>
    );
  }

  const total = scenario.rounds.length;
  const correct = picks.filter((p, i) => p === scenario.rounds[i].answer).length;

  const restart = () => {
    setPicks([]);
    setStep(0);
  };

  if (step === -1) {
    return (
      <Screen>
        <Stack.Screen options={{ title: scenario.title, headerLargeTitleEnabled: false }} />
        <Card style={{ marginTop: space.md, gap: space.md }}>
          <Icon name={scenario.icon} size={32} color={colors.accent} />
          <Text variant="title2">{scenario.title}</Text>
          <Text variant="body">{scenario.intro}</Text>
          <Text variant="footnote" tone="textSecondary">
            {total} rounds · about {scenario.minutes} minutes
          </Text>
        </Card>
        <Callout icon="shield.check" title="A safe simulation">
          Every message, number and website here is fictional. Links are shown as text and cannot be opened.
        </Callout>
        <Button label="Start" icon="play" onPress={() => setStep(0)} style={{ marginTop: space.lg }} />
      </Screen>
    );
  }

  if (step >= total) {
    const perfect = correct === total;
    return (
      <Screen>
        <Stack.Screen options={{ title: scenario.title, headerLargeTitleEnabled: false }} />
        <Card style={{ marginTop: space.md, alignItems: 'center', gap: space.sm, paddingVertical: space.xxl }}>
          <Icon name={perfect ? 'check.circle' : 'learn'} size={44} color={perfect ? colors.success : colors.accent} />
          <Text variant="title1" tabular>
            {correct} / {total}
          </Text>
          <Text variant="subhead" tone="textSecondary" align="center">
            {perfect ? 'Every call right. Your instincts are sharp.' : correct >= total - 1 ? 'Very good — review the one you missed below.' : 'Worth another look — the explanations below show what to watch for.'}
          </Text>
        </Card>
        <Section title="Review">
          <View style={{ gap: space.sm }}>
            {scenario.rounds.map((r, i) => {
              const ok = picks[i] === r.answer;
              return (
                <Row key={r.id} align="flex-start" gap={space.sm}>
                  <Icon name={ok ? 'check.circle' : 'close.circle'} size={18} color={ok ? colors.success : colors.danger} style={{ marginTop: 2 }} />
                  <View style={{ flex: 1 }}>
                    <Text variant="subhead" weight="600">
                      Round {i + 1}: {r.options[r.answer]}
                    </Text>
                    <Text variant="footnote" tone="textSecondary">
                      {r.bestAction}
                    </Text>
                  </View>
                </Row>
              );
            })}
          </View>
        </Section>
        <View style={{ gap: space.sm, marginTop: space.xl }}>
          <Button label="Done" onPress={() => router.back()} />
          <Button label="Try again" variant="secondary" icon="refresh" onPress={restart} />
        </View>
      </Screen>
    );
  }

  const round = scenario.rounds[step];
  const picked = picks[step];
  const revealed = picked !== undefined;
  const right = picked === round.answer;

  return (
    <Screen>
      <Stack.Screen options={{ title: scenario.title, headerLargeTitleEnabled: false }} />
      <Row style={{ marginTop: space.sm }}>
        <Text variant="footnote" tone="textSecondary" style={{ flex: 1 }}>
          Round {step + 1} of {total}
        </Text>
        <Text variant="footnote" tone="textSecondary" tabular>
          {correct} correct
        </Text>
      </Row>
      <View style={{ marginTop: space.sm }}>
        <Meter value={((step + (revealed ? 1 : 0)) / total) * 100} color={colors.accent} />
      </View>

      <View style={{ marginTop: space.lg }}>
        <ArtifactView artifact={round.artifact} />
      </View>

      <Text variant="headline" style={{ marginTop: space.lg }}>
        {round.prompt}
      </Text>
      <View style={{ gap: space.sm, marginTop: space.md }}>
        {round.options.map((opt, i) => {
          const isAnswer = i === round.answer;
          const isPicked = i === picked;
          const state = !revealed ? 'idle' : isAnswer ? 'correct' : isPicked ? 'wrong' : 'muted';
          return (
            <Pressable
              key={opt}
              disabled={revealed}
              accessibilityRole="button"
              accessibilityLabel={`${opt}${state === 'correct' ? ', correct answer' : state === 'wrong' ? ', your answer, incorrect' : ''}`}
              onPress={() => {
                if (i === round.answer) haptic.success();
                else haptic.warning();
                setPicks((p) => {
                  const next = [...p];
                  next[step] = i;
                  return next;
                });
              }}
              style={({ pressed }) => ({
                borderRadius: radius.md,
                borderWidth: 1.5,
                padding: space.md + 2,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.sm,
                borderColor: state === 'correct' ? colors.success : state === 'wrong' ? colors.danger : colors.border,
                backgroundColor: state === 'correct' ? colors.successWash : state === 'wrong' ? colors.dangerWash : colors.surface,
                opacity: state === 'muted' ? 0.55 : pressed ? 0.8 : 1,
              })}
            >
              <Text variant="callout" weight="500" style={{ flex: 1 }}>
                {opt}
              </Text>
              {state === 'correct' && <Icon name="check.circle" size={20} color={colors.success} />}
              {state === 'wrong' && <Icon name="close.circle" size={20} color={colors.danger} />}
            </Pressable>
          );
        })}
      </View>

      {revealed && (
        <Card style={{ marginTop: space.lg, gap: space.md }}>
          <Text variant="headline" tone={right ? 'success' : 'danger'}>
            {right ? 'Correct' : 'Not this time'}
          </Text>
          <Text variant="body">{round.explanation}</Text>
          <View style={{ gap: space.sm }}>
            <Text variant="overline" tone="textSecondary" uppercase>
              What to notice
            </Text>
            {round.clues.map((c) => (
              <Row key={c.text} align="flex-start" gap={space.sm}>
                <Icon name={c.good ? 'check' : 'flag'} size={14} color={c.good ? colors.success : colors.warning} weight="semibold" style={{ marginTop: 3 }} />
                <Text variant="subhead" style={{ flex: 1 }}>
                  {c.text}
                </Text>
              </Row>
            ))}
          </View>
          <Callout tone="accent" icon="shield.check" title="Best action">
            {round.bestAction}
          </Callout>
        </Card>
      )}

      {revealed && (
        <Button
          label={step + 1 === total ? 'See results' : 'Next'}
          style={{ marginTop: space.lg }}
          onPress={() => {
            if (step + 1 === total) {
              const finalCorrect = picks.filter((p, i) => p === scenario.rounds[i].answer).length;
              recordScenario(scenario.id, scenario.title, finalCorrect, total);
            }
            setStep(step + 1);
          }}
        />
      )}
    </Screen>
  );
}
