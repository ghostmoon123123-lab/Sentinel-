import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Icon, IconBadge, Row, Segmented, Text, TextField, ToggleRow, ListGroup, type IconName } from '@/components/ui';
import { cleanText } from '@/lib/validation';
import { useThisDeviceCheck } from '@/services/use-device-check';
import { useSentinel } from '@/store';
import type { Experience } from '@/store/types';
import { maxContentWidth, radius, space, useColors } from '@/theme';

const STEPS = 4;

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [experience, setExperience] = useState<Experience>('comfortable');
  const [checkDevice, setCheckDevice] = useState(Platform.OS !== 'web');
  const completeOnboarding = useSentinel((s) => s.completeOnboarding);
  const enterDemo = useSentinel((s) => s.enterDemo);
  const { run, busy } = useThisDeviceCheck();

  const finish = async (demo: boolean) => {
    if (!demo && checkDevice) {
      try {
        await run();
      } catch {
        // Device checks are best-effort; the user can run them later from Devices.
      }
    }
    completeOnboarding({ name: cleanText(name, 40).trim() || undefined, experience });
    if (demo) enterDemo();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + space.xxl, paddingBottom: insets.bottom + space.xl, paddingHorizontal: space.xl }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ flex: 1, width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' }}>
          <View accessible accessibilityLabel={`Step ${step + 1} of ${STEPS}`} style={{ flexDirection: 'row', gap: 6, marginBottom: space.xxl }}>
            {Array.from({ length: STEPS }).map((_, i) => (
              <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? colors.accent : colors.fillStrong }} />
            ))}
          </View>

          {step === 0 && (
            <View style={{ flex: 1, gap: space.lg }}>
              <View style={{ width: 76, height: 76, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="shield.check.fill" size={42} color="#FFFFFF" />
              </View>
              <Text variant="largeTitle">SENTINEL</Text>
              <Text variant="title3" tone="textSecondary" weight="400">
                A calm, honest view of your personal security — and a clear plan to improve it.
              </Text>
              <View style={{ gap: space.lg, marginTop: space.lg }}>
                <Feature icon="trend" title="A score you can audit" text="Every point is traceable to a specific setting. No mystery numbers, no scare tactics." />
                <Feature icon="checklist" title="Prioritised actions" text="Fix what matters most first, with step-by-step guidance." />
                <Feature icon="learn" title="Practise spotting scams" text="Realistic, harmless simulations of phishing texts, emails and calls." />
              </View>
            </View>
          )}

          {step === 1 && (
            <View style={{ flex: 1, gap: space.lg }}>
              <IconBadge name="lock.fill" color={colors.accent} background={colors.accentWash} size={56} />
              <Text variant="title1">Your data stays yours</Text>
              <View style={{ gap: space.lg }}>
                <Feature icon="lock" title="Encrypted on this device" text="Everything you enter is encrypted with a key kept in the iOS Keychain. There is no SENTINEL account or cloud copy." />
                <Feature icon="key" title="Never your passwords" text="SENTINEL never asks for or stores account passwords — not even to check breaches." />
                <Feature icon="globe" title="Network only when you ask" text="Lookups (breach checks, website checks) happen only when you start them, and each screen says which service is contacted." />
                <Feature icon="trash" title="Delete anytime" text="Export or erase everything from Settings in one step." />
              </View>
            </View>
          )}

          {step === 2 && (
            <View style={{ flex: 1, gap: space.lg }}>
              <IconBadge name="eye" color={colors.accent} background={colors.accentWash} size={56} />
              <Text variant="title1">What SENTINEL can and can’t see</Text>
              <Card style={{ gap: space.sm }}>
                <Text variant="headline" tone="success">
                  Can check automatically
                </Text>
                {['Whether this device has a passcode or Face ID / Touch ID set up', 'This device’s OS version, and whether it is the latest (when Apple’s catalogue is reachable)', 'Basic signs of a jailbroken device (a heuristic, not proof)', 'Public breach databases and website reputation — when you ask'].map((t) => (
                  <Bullet key={t} icon="check" color={colors.success} text={t} />
                ))}
              </Card>
              <Card style={{ gap: space.sm }}>
                <Text variant="headline" tone="textSecondary">
                  Cannot see
                </Text>
                {['Other apps, their data, or your messages and email', 'Your accounts’ settings at Google, Apple, your bank, etc.', 'Your router, other devices, or the wider internet', 'Malware — iOS apps can’t scan other apps'].map((t) => (
                  <Bullet key={t} icon="close" color={colors.textSecondary} text={t} />
                ))}
              </Card>
              <Text variant="footnote" tone="textSecondary">
                Anything SENTINEL can’t verify is a manual check you confirm yourself, and it’s labelled “user-reported” wherever it appears.
              </Text>
            </View>
          )}

          {step === 3 && (
            <View style={{ flex: 1, gap: space.lg }}>
              <IconBadge name="person" color={colors.accent} background={colors.accentWash} size={56} />
              <Text variant="title1">A little about you</Text>
              <TextField label="What should we call you? (optional)" value={name} onChangeText={setName} placeholder="First name" autoCapitalize="words" textContentType="givenName" maxLength={40} />
              <View style={{ gap: space.sm }}>
                <Text variant="subhead" weight="600">
                  How comfortable are you with security settings?
                </Text>
                <Segmented
                  value={experience}
                  onChange={setExperience}
                  options={[
                    { value: 'new', label: 'New to this' },
                    { value: 'comfortable', label: 'Comfortable' },
                    { value: 'advanced', label: 'Advanced' },
                  ]}
                />
                <Text variant="footnote" tone="textSecondary">
                  Used only to tailor explanations. It never changes your score.
                </Text>
              </View>
              {Platform.OS !== 'web' && (
                <ListGroup>
                  <ToggleRow icon="iphone" title="Check this device now" subtitle="Passcode, biometrics and OS version. Takes a second." value={checkDevice} onChange={setCheckDevice} last />
                </ListGroup>
              )}
            </View>
          )}

          <View style={{ gap: space.sm, marginTop: space.xxl }}>
            {step < STEPS - 1 ? (
              <>
                <Button label={step === 0 ? 'Get started' : 'Continue'} onPress={() => setStep(step + 1)} />
                {step > 0 && <Button label="Back" variant="plain" onPress={() => setStep(step - 1)} />}
              </>
            ) : (
              <>
                <Button label="Set up my workspace" icon="shield.check" loading={busy} onPress={() => finish(false)} />
                <Button label="Explore with sample data first" variant="secondary" icon="sparkles" disabled={busy} onPress={() => finish(true)} />
                <Text variant="caption" tone="textTertiary" align="center" style={{ marginTop: space.xs }}>
                  Sample data is clearly labelled and kept separate. You can leave the demo anytime from Settings.
                </Text>
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Feature({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  const colors = useColors();
  return (
    <Row align="flex-start" gap={space.md}>
      <View style={{ width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.accentWash, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={18} color={colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="headline">{title}</Text>
        <Text variant="subhead" tone="textSecondary">
          {text}
        </Text>
      </View>
    </Row>
  );
}

function Bullet({ icon, color, text }: { icon: IconName; color: string; text: string }) {
  return (
    <Row align="flex-start" gap={space.sm}>
      <Icon name={icon} size={14} color={color} weight="bold" style={{ marginTop: 3 }} />
      <Text variant="subhead" style={{ flex: 1 }}>
        {text}
      </Text>
    </Row>
  );
}
