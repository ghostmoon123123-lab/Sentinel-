import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { Button, Callout, Card, ListGroup, Meter, Row, Screen, Section, Segmented, Text, ToggleRow } from '@/components/ui';
import { haptic } from '@/lib/haptics';
import { generatePassphrase, type Passphrase, type PassphraseOptions } from '@/lib/passphrase';
import { space, useColors } from '@/theme';

const DEFAULTS: PassphraseOptions = { words: 5, separator: '-', capitalize: false, includeNumber: false };

const SEPARATORS: { value: PassphraseOptions['separator']; label: string }[] = [
  { value: '-', label: 'Hyphen' },
  { value: ' ', label: 'Space' },
  { value: '.', label: 'Period' },
  { value: '_', label: 'Underscore' },
];

export default function PassphraseScreen() {
  const colors = useColors();
  const [opts, setOptsState] = useState<PassphraseOptions>(DEFAULTS);
  const [phrase, setPhrase] = useState<Passphrase>(() => generatePassphrase(DEFAULTS));
  const [copied, setCopied] = useState(false);

  const setOpts = (next: PassphraseOptions) => {
    setOptsState(next);
    setPhrase(generatePassphrase(next));
    setCopied(false);
  };

  const regenerate = () => {
    haptic.light();
    setPhrase(generatePassphrase(opts));
    setCopied(false);
  };

  const copy = async () => {
    await Clipboard.setStringAsync(phrase.value);
    haptic.success();
    setCopied(true);
  };

  const bits = phrase.entropyBits;
  const strength = bits >= 77 ? 'Excellent' : bits >= 64 ? 'Strong' : bits >= 51 ? 'Good for most accounts' : 'Too short for important accounts';

  return (
    <Screen>
      <Card style={{ marginTop: space.md, gap: space.lg }}>
        <Text variant="title2" selectable style={{ fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', letterSpacing: -0.3 }} accessibilityLabel={`Passphrase: ${phrase.value}`}>
          {phrase.value}
        </Text>
        <View style={{ gap: space.xs }}>
          <Row>
            <Text variant="footnote" tone="textSecondary" style={{ flex: 1 }}>
              {strength}
            </Text>
            <Text variant="footnote" tone="textSecondary" tabular>
              {bits.toFixed(1)} bits of entropy
            </Text>
          </Row>
          <Meter value={Math.min(100, (bits / 90) * 100)} color={bits >= 64 ? colors.success : bits >= 51 ? colors.warning : colors.danger} />
        </View>
        <Row gap={space.sm}>
          <Button label="New" icon="refresh" variant="secondary" onPress={regenerate} style={{ flex: 1 }} />
          <Button label={copied ? 'Copied' : 'Copy'} icon={copied ? 'check' : 'copy'} onPress={copy} style={{ flex: 1 }} />
        </Row>
      </Card>

      <Section title="Options">
        <Card style={{ gap: space.lg }}>
          <View style={{ gap: space.sm }}>
            <Row>
              <Text variant="subhead" weight="600" style={{ flex: 1 }}>
                Words
              </Text>
              <Text variant="subhead" tabular>
                {opts.words}
              </Text>
            </Row>
            <Row gap={space.sm}>
              {[4, 5, 6, 7, 8].map((n) => (
                <Button key={n} label={String(n)} size="small" variant={opts.words === n ? 'primary' : 'secondary'} onPress={() => setOpts({ ...opts, words: n })} style={{ flex: 1 }} />
              ))}
            </Row>
          </View>
          <View style={{ gap: space.sm }}>
            <Text variant="subhead" weight="600">
              Separator
            </Text>
            <Segmented value={opts.separator} onChange={(v) => setOpts({ ...opts, separator: v })} options={SEPARATORS} />
          </View>
        </Card>
        <ListGroup style={{ marginTop: space.md }} footer="Some sites insist on capitals and digits. Capitalising adds no real strength; a digit adds a little.">
          <ToggleRow title="Capitalise words" value={opts.capitalize} onChange={(v) => setOpts({ ...opts, capitalize: v })} />
          <ToggleRow title="Add a digit" value={opts.includeNumber} onChange={(v) => setOpts({ ...opts, includeNumber: v })} last />
        </ListGroup>
      </Section>

      <Section>
        <Callout icon="lock" title="Generated on this device">
          Words are picked from the EFF Large Wordlist (7,776 words, CC BY 3.0) using the system’s cryptographically secure random generator. Nothing is stored or sent. Save the result in your password manager — and clear your clipboard after pasting.
        </Callout>
      </Section>
    </Screen>
  );
}
