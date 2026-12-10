import { Stack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Callout, Card, EmptyState, Icon, ListGroup, ListRow, Row, Screen, Section, Text } from '@/components/ui';
import { lessonById, lessons, type QuizQuestion } from '@/data/lessons';
import { shortDate } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { useSentinel, useWorkspace } from '@/store';
import { radius, space, useColors } from '@/theme';

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const lesson = lessonById(id);
  const ws = useWorkspace();
  const completeLesson = useSentinel((s) => s.completeLesson);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  if (!lesson) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Lesson' }} />
        <EmptyState icon="book" title="Lesson not found" message="This lesson may have been removed in an update." />
      </Screen>
    );
  }

  const completedAt = ws.learn.completedLessons[lesson.id];
  const answered = Object.keys(answers).length;
  const correct = lesson.quiz.filter((q, i) => answers[i] === q.answer).length;
  const quizDone = answered === lesson.quiz.length;
  const idx = lessons.findIndex((l) => l.id === lesson.id);
  const next = lessons[idx + 1];

  return (
    <Screen>
      <Stack.Screen options={{ title: lesson.title, headerLargeTitleEnabled: false }} />

      <Row gap={space.sm} style={{ marginTop: space.sm }}>
        <Icon name={lesson.icon} size={16} color={colors.accent} />
        <Text variant="footnote" tone="textSecondary">
          {lesson.minutes} min read{completedAt ? ` · Completed ${shortDate(completedAt)}` : ''}
        </Text>
      </Row>
      <Text variant="title2" style={{ marginTop: space.sm }}>
        {lesson.title}
      </Text>
      <Text variant="body" tone="textSecondary" style={{ marginTop: space.xs }}>
        {lesson.summary}
      </Text>

      {lesson.sections.map((sec) => (
        <Section key={sec.heading} title={sec.heading}>
          <Text variant="body">{sec.body}</Text>
          {sec.bullets && (
            <View style={{ marginTop: space.md, gap: space.sm }}>
              {sec.bullets.map((b) => (
                <Row key={b} align="flex-start" gap={space.sm}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent, marginTop: 9 }} />
                  <Text variant="body" style={{ flex: 1 }}>
                    {b}
                  </Text>
                </Row>
              ))}
            </View>
          )}
        </Section>
      ))}

      <Section title="Remember">
        <Card tint={colors.accentWash} style={{ borderColor: 'transparent', gap: space.sm }}>
          {lesson.keyPoints.map((k) => (
            <Row key={k} align="flex-start" gap={space.sm}>
              <Icon name="check" size={15} color={colors.accent} weight="bold" style={{ marginTop: 3 }} />
              <Text variant="subhead" style={{ flex: 1 }}>
                {k}
              </Text>
            </Row>
          ))}
        </Card>
      </Section>

      <Section title="Check your understanding" caption={`${lesson.quiz.length} question${lesson.quiz.length === 1 ? '' : 's'}. Tap an answer to see the explanation.`}>
        <View style={{ gap: space.md }}>
          {lesson.quiz.map((q, i) => (
            <QuizCard
              key={q.question}
              q={q}
              index={i}
              picked={answers[i]}
              onPick={(choice) => {
                if (answers[i] !== undefined) return;
                if (choice === q.answer) haptic.success();
                else haptic.warning();
                setAnswers((prev) => ({ ...prev, [i]: choice }));
              }}
            />
          ))}
        </View>
      </Section>

      <Section>
        {quizDone && (
          <Callout tone={correct === lesson.quiz.length ? 'success' : 'info'} icon={correct === lesson.quiz.length ? 'check.circle' : 'info'} title={`${correct} of ${lesson.quiz.length} correct`}>
            {correct === lesson.quiz.length ? 'Nicely done.' : 'Review the explanations above — they are the important part.'}
          </Callout>
        )}
        <View style={{ gap: space.sm, marginTop: space.md }}>
          {!completedAt ? (
            <Button
              label={quizDone ? 'Mark lesson complete' : 'Answer the questions to finish'}
              icon="check"
              disabled={!quizDone}
              onPress={() => {
                completeLesson(lesson.id, lesson.title);
                haptic.success();
              }}
            />
          ) : (
            <Callout tone="success" icon="check.circle">
              {`Lesson completed ${shortDate(completedAt)}.`}
            </Callout>
          )}
          {next && (
            <Button
              label={`Next: ${next.title}`}
              variant="secondary"
              onPress={() => router.replace({ pathname: '/learn/lesson/[id]', params: { id: next.id } })}
            />
          )}
        </View>
      </Section>

      {lesson.related && lesson.related.length > 0 && (
        <Section title="Put it into practice">
          <ListGroup>
            {lesson.related.map((r, i) => (
              <ListRow key={r.route} title={r.label} icon="tools" href={r.route as Href} last={i === lesson.related!.length - 1} />
            ))}
          </ListGroup>
        </Section>
      )}
    </Screen>
  );
}

function QuizCard({ q, index, picked, onPick }: { q: QuizQuestion; index: number; picked?: number; onPick: (i: number) => void }) {
  const colors = useColors();
  const revealed = picked !== undefined;
  return (
    <Card>
      <Text variant="caption" tone="textSecondary">
        Question {index + 1}
      </Text>
      <Text variant="headline" style={{ marginTop: 2 }}>
        {q.question}
      </Text>
      <View style={{ gap: space.sm, marginTop: space.md }}>
        {q.options.map((opt, i) => {
          const isAnswer = i === q.answer;
          const isPicked = i === picked;
          const state = !revealed ? 'idle' : isAnswer ? 'correct' : isPicked ? 'wrong' : 'muted';
          const border = state === 'correct' ? colors.success : state === 'wrong' ? colors.danger : colors.border;
          const bg = state === 'correct' ? colors.successWash : state === 'wrong' ? colors.dangerWash : colors.surface;
          return (
            <Pressable
              key={opt}
              accessibilityRole="button"
              accessibilityState={{ disabled: revealed, selected: isPicked }}
              accessibilityLabel={`${opt}${revealed ? (isAnswer ? ', correct answer' : isPicked ? ', your answer, incorrect' : '') : ''}`}
              disabled={revealed}
              onPress={() => onPick(i)}
              style={({ pressed }) => ({
                borderWidth: 1.5,
                borderColor: border,
                backgroundColor: bg,
                borderRadius: radius.md,
                padding: space.md,
                opacity: state === 'muted' ? 0.6 : pressed ? 0.8 : 1,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.sm,
              })}
            >
              <Text variant="subhead" style={{ flex: 1 }}>
                {opt}
              </Text>
              {state === 'correct' && <Icon name="check.circle" size={18} color={colors.success} />}
              {state === 'wrong' && <Icon name="close.circle" size={18} color={colors.danger} />}
            </Pressable>
          );
        })}
      </View>
      {revealed && (
        <View style={{ marginTop: space.md }}>
          <Text variant="subhead" weight="600" tone={picked === q.answer ? 'success' : 'danger'}>
            {picked === q.answer ? 'Correct' : 'Not quite'}
          </Text>
          <Text variant="subhead" tone="textSecondary" style={{ marginTop: 2 }}>
            {q.explanation}
          </Text>
        </View>
      )}
    </Card>
  );
}
