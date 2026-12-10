import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import {
  Button,
  Callout,
  Card,
  EmptyState,
  EvidenceBadge,
  Icon,
  Pill,
  Row,
  Screen,
  Section,
  SeverityBadge,
  Text,
} from '@/components/ui';
import { breachExposesPasswords } from '@/engine/checks/exposure';
import { useAssessment } from '@/engine/hooks';
import { relativeTime } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { maskEmail } from '@/lib/validation';
import { useBreachCheck } from '@/services/use-breach-check';
import { useSentinel, useWorkspace } from '@/store';
import { space, useColors } from '@/theme';

const PROVIDER = { xposedornot: 'XposedOrNot', hibp: 'Have I Been Pwned', sample: 'Sample data' };

export default function EmailDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const ws = useWorkspace();
  const a = useAssessment();
  const setAddressed = useSentinel((s) => s.setBreachAddressed);
  const removeEmail = useSentinel((s) => s.removeEmail);
  const runCheck = useBreachCheck();
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const e = ws.emails.find((x) => x.id === id);

  if (!e) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Email' }} />
        <EmptyState icon="envelope" title="Not found" message="This address is no longer monitored." action={{ label: 'Back', onPress: () => router.back() }} />
      </Screen>
    );
  }

  const linked = ws.accounts.filter((acct) => acct.login?.toLowerCase() === e.email);
  const recFor = (name: string) => a.recommendations.find((r) => r.id === `breach:${e.id}:${name}`);

  const check = async () => {
    setBusy(true);
    await runCheck(e.id, e.email);
    setBusy(false);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: maskEmail(e.email), headerLargeTitleEnabled: false }} />

      <Card>
        <Text variant="headline">{e.email}</Text>
        <Text variant="footnote" tone="textSecondary" style={{ marginTop: 2 }}>
          {e.lastCheckedAt ? `Checked ${relativeTime(e.lastCheckedAt).toLowerCase()} via ${PROVIDER[e.lastSource ?? 'xposedornot']}` : 'Not checked yet'}
        </Text>
        {e.lastError && (
          <Text variant="footnote" tone="danger" style={{ marginTop: space.xs }}>
            Last attempt failed: {e.lastError}
          </Text>
        )}
        <Button label={e.lastCheckedAt ? 'Check again' : 'Run check'} icon="refresh" variant="tinted" size="medium" onPress={check} loading={busy} style={{ marginTop: space.md }} />
        {linked.length > 0 && (
          <Text variant="caption" tone="textTertiary" style={{ marginTop: space.sm }}>
            Linked accounts: {linked.map((l) => l.service).join(', ')}
          </Text>
        )}
      </Card>

      {e.breaches === null && (
        <View style={{ marginTop: space.lg }}>
          <Callout tone="success" icon="shield.check" title="No known breaches reported">
            The provider has no record of this address in the breaches it tracks. That is good news, but not a guarantee — many breaches are never made public.
          </Callout>
        </View>
      )}

      {e.breaches && e.breaches.length > 0 && (
        <Section title={`${e.breaches.length} breach${e.breaches.length === 1 ? '' : 'es'}`} caption="Newest first. Mark each one addressed once you have responded.">
          <View style={{ gap: space.sm }}>
            {e.breaches.map((b) => {
              const addressed = Boolean(e.addressed[b.name]);
              const rec = recFor(b.name);
              const open = expanded === b.name;
              return (
                <Card key={b.name}>
                  <Pressable onPress={() => setExpanded(open ? null : b.name)} accessibilityRole="button" accessibilityLabel={`${b.name} breach details`}>
                    <Row align="flex-start" gap={space.md}>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Row gap={space.xs} style={{ flexWrap: 'wrap' }}>
                          {addressed ? <Pill label="Addressed" fg={colors.success} bg={colors.successWash} icon="check" /> : rec ? <SeverityBadge severity={rec.severity} /> : null}
                          {breachExposesPasswords(b) && <Pill label="Passwords" fg={colors.danger} bg={colors.dangerWash} icon="key" />}
                          <EvidenceBadge source={e.lastSource === 'sample' ? 'estimated' : 'verified'} />
                        </Row>
                        <Text variant="headline">{b.name}</Text>
                        <Text variant="footnote" tone="textSecondary">
                          {[b.domain, b.date, b.records ? `${b.records.toLocaleString()} records` : null].filter(Boolean).join(' · ')}
                        </Text>
                      </View>
                      <Icon name="chevron.right" size={12} color={colors.textTertiary} style={{ transform: [{ rotate: open ? '90deg' : '0deg' }], marginTop: 6 }} />
                    </Row>
                  </Pressable>
                  <Text variant="footnote" style={{ marginTop: space.sm }}>
                    <Text variant="footnote" weight="600">
                      Exposed:{' '}
                    </Text>
                    {b.dataClasses.join(', ') || 'Not specified'}
                  </Text>
                  {open && (
                    <View style={{ marginTop: space.sm, gap: space.sm }}>
                      {b.description && (
                        <Text variant="footnote" tone="textSecondary">
                          {b.description}
                        </Text>
                      )}
                      {rec && rec.action.steps.length > 0 && (
                        <View style={{ gap: 4 }}>
                          <Text variant="footnote" weight="600">
                            What to do
                          </Text>
                          {rec.action.steps.map((s, i) => (
                            <Text key={i} variant="footnote" tone="textSecondary">
                              {i + 1}. {s}
                            </Text>
                          ))}
                        </View>
                      )}
                      {b.verified === false && (
                        <Text variant="caption" tone="warning">
                          The provider marks this breach as unverified.
                        </Text>
                      )}
                    </View>
                  )}
                  <Button
                    label={addressed ? 'Marked as addressed' : 'Mark as addressed'}
                    icon={addressed ? 'check' : undefined}
                    variant={addressed ? 'secondary' : 'tinted'}
                    size="small"
                    style={{ marginTop: space.md, alignSelf: 'flex-start' }}
                    onPress={() => {
                      setAddressed(e.id, b.name, !addressed);
                      if (!addressed) haptic.success();
                    }}
                  />
                </Card>
              );
            })}
          </View>
        </Section>
      )}

      <Section title="About this check">
        <Text variant="footnote" tone="textSecondary">
          Results come from {PROVIDER[e.lastSource ?? 'xposedornot']}, which aggregates publicly disclosed breach datasets. A listing means the address was in leaked data — not that an account was taken over. SENTINEL never sends or stores passwords.
        </Text>
      </Section>

      <Button
        label="Stop monitoring this address"
        variant="destructive"
        size="medium"
        style={{ marginTop: space.xxl }}
        onPress={() =>
          Alert.alert('Stop monitoring?', 'The address and its results will be deleted from this device.', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete',
              style: 'destructive',
              onPress: () => {
                removeEmail(e.id);
                router.back();
              },
            },
          ])
        }
      />
    </Screen>
  );
}
