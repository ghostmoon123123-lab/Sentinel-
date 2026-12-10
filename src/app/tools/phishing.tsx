import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Callout, Card, Icon, Row, Screen, Section, Text, TextField } from '@/components/ui';
import { haptic } from '@/lib/haptics';
import { analyseMessage, type MessageAnalysis } from '@/lib/message-analyzer';
import { space, useColors } from '@/theme';

const SAMPLE =
  'Parcelway: Your parcel could not be delivered due to an unpaid customs fee of £1.45. Pay within 12 hours or it will be returned: https://parcelway-redelivery.help/p/8KD2';

export default function MessageAnalyzer() {
  const router = useRouter();
  const colors = useColors();
  const [text, setText] = useState('');
  const [result, setResult] = useState<MessageAnalysis | null>(null);

  const analyse = (value = text) => {
    if (!value.trim()) return;
    const r = analyseMessage(value);
    setResult(r);
    if (r.level === 'high') haptic.warning();
    else haptic.success();
  };

  const paste = async () => {
    const v = await Clipboard.getStringAsync();
    if (v) {
      setText(v.slice(0, 5000));
      analyse(v);
    }
  };

  const tone = !result ? colors.textSecondary : result.level === 'high' ? colors.danger : result.level === 'medium' ? colors.warning : result.level === 'low' ? colors.info : colors.success;

  return (
    <Screen>
      <Text variant="body" tone="textSecondary" style={{ marginTop: space.md }}>
        Paste a text message or email you’re unsure about. SENTINEL highlights common warning signs and explains each one. The analysis runs on this device — nothing is sent.
      </Text>

      <View style={{ marginTop: space.lg, gap: space.md }}>
        <TextField
          value={text}
          onChangeText={(v) => {
            setText(v);
            setResult(null);
          }}
          placeholder="Paste or type the message here"
          multiline
          maxLength={5000}
          style={{ minHeight: 140, textAlignVertical: 'top' }}
          accessibilityLabel="Message to analyse"
        />
        <Row gap={space.sm}>
          <Button label="Paste" icon="copy" variant="secondary" onPress={paste} style={{ flex: 1 }} />
          <Button label="Analyse" icon="search" onPress={() => analyse()} disabled={!text.trim()} style={{ flex: 1 }} />
        </Row>
        {!text && (
          <Button
            label="Try an example"
            variant="plain"
            size="small"
            onPress={() => {
              setText(SAMPLE);
              analyse(SAMPLE);
            }}
          />
        )}
      </View>

      {result && (
        <>
          <Card style={{ marginTop: space.lg, gap: space.sm }}>
            <Row gap={space.sm}>
              <Icon name={result.level === 'none' ? 'info' : 'warning'} size={22} color={tone} />
              <Text variant="title3" style={{ color: tone, flex: 1 }}>
                {result.headline}
              </Text>
            </Row>
            <Text variant="subhead" tone="textSecondary">
              {result.level === 'none'
                ? 'This doesn’t contain the patterns SENTINEL looks for. That doesn’t prove it is genuine — if it asks you to do anything, use the official app or website instead of the message.'
                : result.level === 'high'
                  ? 'Treat this as a likely scam. Don’t tap links, call numbers or reply. If you’re worried about an account, open its app or type its address yourself.'
                  : 'Be careful. Verify through a channel you already trust before acting on anything in this message.'}
            </Text>
          </Card>

          {result.signals.length > 0 && (
            <Section title="What we noticed">
              <View style={{ gap: space.sm }}>
                {result.signals.map((s) => (
                  <Card key={s.id} style={{ gap: 4 }}>
                    <Row gap={space.sm}>
                      <Icon name="flag" size={14} color={s.weight >= 3 ? colors.danger : colors.warning} />
                      <Text variant="headline" style={{ flex: 1 }}>
                        {s.title}
                      </Text>
                    </Row>
                    <Text variant="subhead" tone="textSecondary">
                      {s.detail}
                    </Text>
                    {s.excerpt && (
                      <Text variant="footnote" style={{ fontStyle: 'italic', marginTop: 2 }}>
                        “{s.excerpt}”
                      </Text>
                    )}
                  </Card>
                ))}
              </View>
            </Section>
          )}

          {result.links.length > 0 && (
            <Section title="Links in the message" caption="Run a full check — registration age, DNS and known-threat lists. The link itself is never opened.">
              <View style={{ gap: space.sm }}>
                {result.links.map((l) => (
                  <Card key={l.host} onPress={() => router.push({ pathname: '/exposure/website', params: { url: l.raw } })} accessibilityLabel={`Check ${l.host}`}>
                    <Row gap={space.sm}>
                      <Icon name="link" size={16} color={colors.accent} />
                      <View style={{ flex: 1 }}>
                        <Text variant="subhead" weight="600" numberOfLines={1}>
                          {l.host}
                        </Text>
                        <Text variant="caption" tone="textSecondary" numberOfLines={1}>
                          {l.raw}
                        </Text>
                      </View>
                      <Text variant="subhead" tone="accent">
                        Check
                      </Text>
                    </Row>
                  </Card>
                ))}
              </View>
            </Section>
          )}

          <Section>
            <Callout icon="info" title="About this analysis">
              It recognises persuasion patterns and link tricks used in common scams. It can miss well-crafted messages and occasionally flag genuine ones — your judgement and verifying through official channels always come first.
            </Callout>
          </Section>
        </>
      )}
    </Screen>
  );
}
