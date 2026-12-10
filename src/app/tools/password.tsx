import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Callout, Card, Icon, Meter, Row, Screen, Section, Text, TextField } from '@/components/ui';
import { estimateStrength } from '@/lib/password-strength';
import { space, useColors } from '@/theme';

export default function PasswordStrengthScreen() {
  const colors = useColors();
  const router = useRouter();
  const [value, setValue] = useState('');
  const [visible, setVisible] = useState(false);
  const result = useMemo(() => (value ? estimateStrength(value) : null), [value]);
  const tone = !result ? colors.textTertiary : [colors.critical, colors.danger, colors.warning, colors.success, colors.success][result.level];

  return (
    <Screen>
      <Callout tone="accent" icon="lock" title="Stays on this device">
        <Text variant="footnote" tone="textSecondary">
          What you type here is evaluated locally, held only in memory while this screen is open, and never saved or sent. For safety, try a password{' '}
          <Text variant="footnote" weight="700">
            similar
          </Text>{' '}
          to one you use rather than the real thing.
        </Text>
      </Callout>

      <View style={{ marginTop: space.lg }}>
        <TextField
          label="Password to test"
          value={value}
          onChangeText={setValue}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          textContentType="none"
          spellCheck={false}
          importantForAutofill="no"
          placeholder="Type a sample password"
          right={
            <Pressable hitSlop={10} onPress={() => setVisible((v) => !v)} accessibilityRole="button" accessibilityLabel={visible ? 'Hide password' : 'Show password'}>
              <Icon name={visible ? 'eye.slash' : 'eye'} size={18} color={colors.textSecondary} />
            </Pressable>
          }
        />
      </View>

      {result && (
        <Card style={{ marginTop: space.lg, gap: space.md }}>
          <Row>
            <Text variant="title2" style={{ color: tone, flex: 1 }}>
              {result.label}
            </Text>
            <Text variant="footnote" tone="textSecondary" tabular>
              ≈ {result.bits} bits
            </Text>
          </Row>
          <Meter value={Math.min(100, (result.bits / 90) * 100)} color={tone} height={8} />
          <View style={{ gap: space.xs }}>
            <Row>
              <Text variant="subhead" style={{ flex: 1 }}>
                Guessing through a login page
              </Text>
              <Text variant="subhead" weight="600">
                {result.online}
              </Text>
            </Row>
            <Row>
              <Text variant="subhead" style={{ flex: 1 }}>
                Cracking a leaked database
              </Text>
              <Text variant="subhead" weight="600">
                {result.offline}
              </Text>
            </Row>
            <Text variant="caption" tone="textTertiary">
              Rough estimates assuming 10 guesses/second online and 10 billion/second offline against a fast hash. Real attackers use smarter word lists, so treat these as optimistic.
            </Text>
          </View>
          {result.warnings.map((w) => (
            <Row key={w} align="flex-start" gap={space.sm}>
              <Icon name="warning" size={14} color={colors.warning} style={{ marginTop: 3 }} />
              <Text variant="subhead" style={{ flex: 1 }}>
                {w}
              </Text>
            </Row>
          ))}
          {result.suggestions.map((w) => (
            <Row key={w} align="flex-start" gap={space.sm}>
              <Icon name="check" size={14} color={colors.accent} style={{ marginTop: 3 }} />
              <Text variant="subhead" style={{ flex: 1 }}>
                {w}
              </Text>
            </Row>
          ))}
        </Card>
      )}

      <Section title="What really matters">
        <Card style={{ gap: space.md }}>
          {[
            ['Unique beats clever', 'A strong password reused on two sites is only as safe as the weaker site. Breached passwords are tried everywhere.'],
            ['Length beats symbols', 'Each extra character multiplies the work. “P@ssw0rd!” is weaker than five random words.'],
            ['Let a manager remember', 'A password manager makes unique passwords effortless and refuses to fill on fake sites.'],
          ].map(([t, d]) => (
            <View key={t}>
              <Text variant="headline">{t}</Text>
              <Text variant="subhead" tone="textSecondary">
                {d}
              </Text>
            </View>
          ))}
        </Card>
        <Button label="Generate a passphrase" icon="dice" variant="tinted" onPress={() => router.push('/tools/passphrase')} style={{ marginTop: space.lg }} />
      </Section>
    </Screen>
  );
}
