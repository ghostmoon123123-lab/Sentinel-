import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RichText } from '@/components/rich-text';
import { Button, Card, Chip, DemoBanner, Icon, Pill, Row, Text, ToggleRow, ListGroup } from '@/components/ui';
import { useAssessment } from '@/engine/hooks';
import { answerOffline, OFFLINE_SUGGESTIONS, type Guidance } from '@/lib/guidance';
import { haptic } from '@/lib/haptics';
import { describeError } from '@/lib/logger';
import { askSentinelAI, buildSecuritySummary, type ChatTurn } from '@/services/assistant';
import { getBackendStatus, type BackendStatus } from '@/services/backend';
import { useSentinel, useWorkspace } from '@/store';
import { maxContentWidth, radius, space, type as typeScale, useColors } from '@/theme';

type Message =
  | { id: string; role: 'user'; text: string }
  | { id: string; role: 'assistant'; mode: 'ai'; text: string; truncated?: boolean }
  | { id: string; role: 'assistant'; mode: 'offline'; guidance: Guidance; note?: string };

let seq = 0;
const nextId = () => `m${++seq}`;

export default function Assistant() {
  const params = useLocalSearchParams<{ q?: string }>();
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const ws = useWorkspace();
  const a = useAssessment();
  const shareContext = useSentinel((s) => s.preferences.assistantShareContext);
  const setPreferences = useSentinel((s) => s.setPreferences);
  const [status, setStatus] = useState<BackendStatus | null | undefined>(undefined);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState(params.q ?? '');
  const [busy, setBusy] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const scroller = useRef<ScrollViewInstance>(null);

  const aiAvailable = Boolean(status?.integrations.assistant);
  const summary = useMemo(() => buildSecuritySummary(ws, a), [ws, a]);

  useEffect(() => {
    getBackendStatus().then(setStatus);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(t);
  }, [messages.length, busy]);

  const send = async (raw?: string) => {
    const text = (raw ?? input).trim().slice(0, 4000);
    if (!text || busy) return;
    haptic.light();
    setInput('');
    const userMsg: Message = { id: nextId(), role: 'user', text };
    const history = [...messages, userMsg];
    setMessages(history);

    if (!aiAvailable) {
      setMessages([...history, { id: nextId(), role: 'assistant', mode: 'offline', guidance: answerOffline(text, { ws, a }) }]);
      return;
    }

    setBusy(true);
    try {
      // Only plain user/assistant text is sent; offline answers are summarised as text.
      const turns: ChatTurn[] = history.map((m) =>
        m.role === 'user' ? { role: 'user', content: m.text } : { role: 'assistant', content: m.mode === 'ai' ? m.text : m.guidance.text },
      );
      const res = await askSentinelAI(turns, shareContext ? summary : undefined);
      setMessages((prev) => [...prev, { id: nextId(), role: 'assistant', mode: 'ai', text: res.reply || 'I don’t have an answer for that.', truncated: res.truncated }]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { id: nextId(), role: 'assistant', mode: 'offline', guidance: answerOffline(text, { ws, a }), note: `Couldn’t reach Sentinel Intelligence (${describeError(error)}). Showing offline guidance instead.` },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const empty = messages.length === 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen
        options={{
          title: 'Sentinel Intelligence',
          headerRight: () => (
            <Pressable hitSlop={10} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close">
              <Text variant="body" tone="accent" weight="600">
                Done
              </Text>
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 56 : 0}>
        <ScrollView ref={scroller} contentContainerStyle={{ padding: space.lg, paddingBottom: space.xl }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
          <View style={{ width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', gap: space.md }}>
            <DemoBanner />
            <Row gap={space.sm}>
              {status === undefined ? (
                <ActivityIndicator size="small" />
              ) : aiAvailable ? (
                <Pill label="AI · Claude via SENTINEL backend" fg={colors.accent} bg={colors.accentWash} icon="sparkles" />
              ) : (
                <Pill label="Offline guidance · not AI" fg={colors.textSecondary} bg={colors.fill} icon="book" />
              )}
            </Row>

            {empty && (
              <Card style={{ gap: space.md }}>
                <Icon name="sparkles" size={28} color={colors.accent} />
                <Text variant="title3">Ask about your security</Text>
                <Text variant="subhead" tone="textSecondary">
                  {aiAvailable
                    ? 'Answers are generated by Claude and grounded in your SENTINEL data if you choose to share it. AI can be wrong — verify important steps.'
                    : 'The AI backend isn’t configured, so answers come from SENTINEL’s built-in guidance: curated advice combined with the data you’ve entered. Nothing leaves this device.'}
                </Text>
                {aiAvailable && (
                  <>
                    <ListGroup>
                      <ToggleRow
                        title="Share my security summary"
                        subtitle="Scores, account names and settings, device checks, masked emails. Never notes, logins or passwords."
                        value={shareContext}
                        onChange={(v) => setPreferences({ assistantShareContext: v })}
                        last
                      />
                    </ListGroup>
                    <Pressable onPress={() => setShowSummary((v) => !v)} accessibilityRole="button">
                      <Text variant="footnote" tone="accent">
                        {showSummary ? 'Hide exactly what’s shared' : 'Preview exactly what’s shared'}
                      </Text>
                    </Pressable>
                    {showSummary && (
                      <View style={{ backgroundColor: colors.fill, borderRadius: radius.md, padding: space.md }}>
                        <Text variant="caption" selectable style={{ fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }}>
                          {summary}
                        </Text>
                      </View>
                    )}
                  </>
                )}
                <Text variant="caption" tone="textTertiary">
                  Conversations aren’t saved. Never share passwords or codes here.
                </Text>
              </Card>
            )}

            {empty && (
              <View style={{ gap: space.sm }}>
                {OFFLINE_SUGGESTIONS.map((s) => (
                  <Chip key={s} label={s} onPress={() => send(s)} />
                ))}
              </View>
            )}

            {messages.map((m) =>
              m.role === 'user' ? (
                <View key={m.id} style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: colors.accent, borderRadius: 18, borderBottomRightRadius: 6, paddingHorizontal: space.md + 2, paddingVertical: space.sm + 2 }}>
                  <Text variant="body" style={{ color: '#FFFFFF' }} selectable>
                    {m.text}
                  </Text>
                </View>
              ) : (
                <AssistantBubble key={m.id} message={m} onLink={(href) => router.push(href)} />
              ),
            )}

            {busy && (
              <Row gap={space.sm} style={{ paddingVertical: space.sm }}>
                <ActivityIndicator size="small" />
                <Text variant="footnote" tone="textSecondary">
                  Thinking…
                </Text>
              </Row>
            )}
          </View>
        </ScrollView>

        <View style={{ borderTopWidth: 0.5, borderTopColor: colors.separator, backgroundColor: colors.surface, paddingHorizontal: space.md, paddingTop: space.sm, paddingBottom: Math.max(insets.bottom, space.sm) }}>
          <Row gap={space.sm} align="flex-end" style={{ width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' }}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={aiAvailable ? 'Ask Sentinel Intelligence' : 'Ask a security question'}
              placeholderTextColor={colors.textTertiary}
              multiline
              maxLength={4000}
              accessibilityLabel="Message"
              style={[typeScale.body, { flex: 1, maxHeight: 120, color: colors.text, backgroundColor: colors.fill, borderRadius: 20, paddingHorizontal: space.md, paddingTop: 10, paddingBottom: 10 }]}
            />
            <Pressable
              onPress={() => send()}
              disabled={!input.trim() || busy}
              accessibilityRole="button"
              accessibilityLabel="Send"
              style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: input.trim() && !busy ? colors.accent : colors.fillStrong, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name="send" size={18} color="#FFFFFF" weight="bold" />
            </Pressable>
          </Row>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function AssistantBubble({ message, onLink }: { message: Extract<Message, { role: 'assistant' }>; onLink: (href: Guidance['links'][number]['href']) => void }) {
  const colors = useColors();
  return (
    <Card style={{ gap: space.md, alignSelf: 'stretch' }}>
      {message.mode === 'ai' ? (
        <>
          <RichText text={message.text} />
          {message.truncated && (
            <Text variant="caption" tone="textTertiary">
              The answer was cut short. Ask a follow-up to continue.
            </Text>
          )}
          <Row gap={space.xs}>
            <Icon name="sparkles" size={12} color={colors.textTertiary} />
            <Text variant="caption" tone="textTertiary">
              AI-generated. It only knows what’s in your summary and can be wrong.
            </Text>
          </Row>
        </>
      ) : (
        <>
          {message.note && (
            <Text variant="footnote" tone="warning">
              {message.note}
            </Text>
          )}
          <Text variant="caption" tone="textSecondary" uppercase>
            {message.guidance.topic === 'none' ? 'Offline guidance' : `Offline guidance · ${message.guidance.topic}`}
          </Text>
          <RichText text={message.guidance.text} />
          {message.guidance.facts.length > 0 && (
            <View style={{ backgroundColor: colors.fill, borderRadius: radius.md, padding: space.md, gap: 4 }}>
              <Text variant="caption" weight="600" tone="textSecondary" uppercase>
                From your data
              </Text>
              {message.guidance.facts.map((f) => (
                <Text key={f} variant="footnote">
                  • {f}
                </Text>
              ))}
            </View>
          )}
          {message.guidance.links.length > 0 && (
            <View style={{ gap: space.xs }}>
              {message.guidance.links.map((l) => (
                <Button key={l.label} label={l.label} size="small" variant="tinted" icon="chevron.right" onPress={() => onLink(l.href)} style={{ alignSelf: 'flex-start' }} />
              ))}
            </View>
          )}
        </>
      )}
    </Card>
  );
}
