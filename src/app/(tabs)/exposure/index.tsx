import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { GlobalHeaderButtons } from '@/components/header-buttons';
import {
  Button,
  Callout,
  Card,
  IconBadge,
  ListGroup,
  ListRow,
  Row,
  Screen,
  Section,
  Text,
  TextField,
} from '@/components/ui';
import { checklists } from '@/data/checklists';
import { breachExposesPasswords } from '@/engine/checks/exposure';
import { relativeTime } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { isValidEmail, maskEmail } from '@/lib/validation';
import { useBreachCheck } from '@/services/use-breach-check';
import { useSentinel, useWorkspace } from '@/store';
import { space, useColors } from '@/theme';

export default function ExposureScreen() {
  const router = useRouter();
  const colors = useColors();
  const ws = useWorkspace();
  const consent = useSentinel((s) => s.preferences.breachLookupConsent);
  const setPrefs = useSentinel((s) => s.setPreferences);
  const addEmail = useSentinel((s) => s.addEmail);
  const runCheck = useBreachCheck();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const footprintAnswered = Object.keys(ws.checklists.footprint).length;
  const totalBreaches = ws.emails.reduce((s, e) => s + (e.breaches?.length ?? 0), 0);
  const pwBreaches = ws.emails.reduce((s, e) => s + (e.breaches?.filter((b) => breachExposesPasswords(b) && !e.addressed[b.name]).length ?? 0), 0);

  const submit = async () => {
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    const doIt = async () => {
      setBusy(true);
      const id = addEmail(email);
      setEmail('');
      if (id) {
        await runCheck(id, email.trim().toLowerCase());
        router.push({ pathname: '/exposure/email/[id]', params: { id } });
      }
      setBusy(false);
    };
    if (!consent) {
      Alert.alert(
        'Send this address to a breach service?',
        'To check for breaches, SENTINEL sends only this email address over HTTPS to XposedOrNot (or Have I Been Pwned if configured on your backend). No password or other data is sent. Results are stored encrypted on this iPhone.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Allow and check',
            onPress: () => {
              setPrefs({ breachLookupConsent: true });
              void doIt();
            },
          },
        ],
      );
      return;
    }
    await doIt();
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Exposure', headerRight: () => <GlobalHeaderButtons /> }} />

      <Text variant="subhead" tone="textSecondary">
        What is known about you outside your devices: breached data, public profiles and the links you are asked to trust.
      </Text>

      {ws.emails.length > 0 && (
        <Row gap={space.sm} style={{ marginTop: space.lg }}>
          <Card style={{ flex: 1 }}>
            <Text variant="title2" tabular>
              {totalBreaches}
            </Text>
            <Text variant="footnote" tone="textSecondary">
              Breach listings found
            </Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Text variant="title2" tabular style={{ color: pwBreaches ? colors.danger : colors.success }}>
              {pwBreaches}
            </Text>
            <Text variant="footnote" tone="textSecondary">
              Password exposures to address
            </Text>
          </Card>
        </Row>
      )}

      <Section title="Email breach monitoring" caption="Checks public breach datasets for an address. It cannot see private or unreported breaches.">
        {ws.emails.length > 0 && (
          <ListGroup style={{ marginBottom: space.md }}>
            {ws.emails.map((e, i) => {
              const count = e.breaches?.length ?? 0;
              const open = e.breaches?.filter((b) => !e.addressed[b.name]).length ?? 0;
              const subtitle =
                e.breaches === undefined
                  ? e.lastError ?? 'Not checked yet'
                  : count === 0
                    ? `No known breaches · ${relativeTime(e.lastCheckedAt)}`
                    : `${count} breach${count === 1 ? '' : 'es'}${open ? ` · ${open} to review` : ' · all addressed'} · ${relativeTime(e.lastCheckedAt)}`;
              return (
                <ListRow
                  key={e.id}
                  icon="envelope"
                  iconColor={e.breaches === undefined ? colors.textTertiary : open ? colors.warning : colors.success}
                  title={maskEmail(e.email)}
                  subtitle={subtitle}
                  href={{ pathname: '/exposure/email/[id]', params: { id: e.id } }}
                  last={i === ws.emails.length - 1}
                />
              );
            })}
          </ListGroup>
        )}
        <Card>
          <TextField
            placeholder="name@example.com"
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              setError(null);
            }}
            error={error ?? undefined}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="search"
            onSubmitEditing={submit}
            maxLength={254}
            accessibilityLabel="Email address to check"
          />
          <Button label="Check for breaches" icon="search" onPress={submit} loading={busy} style={{ marginTop: space.md }} />
          <Text variant="caption" tone="textTertiary" style={{ marginTop: space.sm }}>
            Only the address is sent. Never enter a password in SENTINEL.
          </Text>
        </Card>
      </Section>

      <Section title="Tools">
        <ListGroup>
          <ListRow icon="globe" iconColor={colors.accent} iconBackground={colors.accentWash} title="Check a website or link" subtitle="Look-alike domains, domain age, threat lists" href="/exposure/website" />
          <ListRow icon="envelope.shield" iconColor={colors.accent} iconBackground={colors.accentWash} title="Email domain check" subtitle="SPF, DMARC and mail records for any domain" href="/tools/email-domain" />
          <ListRow icon="tray" iconColor={colors.accent} iconBackground={colors.accentWash} title="Recently disclosed breaches" subtitle="Live feed from Have I Been Pwned" href="/exposure/breaches" last />
        </ListGroup>
      </Section>

      <Section title="Reduce your footprint">
        <Card onPress={() => router.push({ pathname: '/checklist/[id]', params: { id: 'footprint' } })} accessibilityLabel="Digital footprint reduction checklist">
          <Row gap={space.md}>
            <IconBadge name="eye.slash" color={colors.accent} background={colors.accentWash} />
            <View style={{ flex: 1 }}>
              <Text variant="subhead" weight="600">
                {checklists.footprint.title}
              </Text>
              <Text variant="footnote" tone="textSecondary">
                {footprintAnswered}/{checklists.footprint.items.length} done · opt-outs, aliases, old accounts
              </Text>
            </View>
          </Row>
        </Card>
      </Section>

      <View style={{ marginTop: space.xxl }}>
        <Callout icon="info" title="What a breach listing means">
          Your address appeared in a dataset leaked from that service. It does not mean your account there — or anywhere else — was accessed. The risk depends on what was exposed: passwords matter most, especially if you reused them.
        </Callout>
      </View>
    </Screen>
  );
}
