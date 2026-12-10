import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Button, Callout, Card, Chip, EmptyState, Icon, Pill, Row, Screen, Section, Text, ToggleRow, ListGroup } from '@/components/ui';
import { importanceInfo, twoFactorInfo } from '@/data/catalog';
import { TWO_FA_POINTS } from '@/engine/checks/accounts';
import { addDays, shortDate } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { useSentinel, useWorkspace } from '@/store';
import type { Account, TwoFactorMethod, TwoFactorPlanEntry } from '@/store/types';
import { space, useColors } from '@/theme';

const IMPORTANCE_ORDER = { critical: 0, high: 1, standard: 2 } as const;
const TARGETS: TwoFactorMethod[] = ['passkey', 'security-key', 'authenticator'];

function suggestedTarget(a: Account): TwoFactorMethod {
  if (a.importance === 'critical') return 'passkey';
  if (a.twoFactor === 'authenticator') return 'passkey';
  return 'authenticator';
}

const STEPS: Record<string, string[]> = {
  passkey: [
    'Open the account’s Security or Sign-in settings (on the website or app).',
    'Look for “Passkeys” and choose Create or Add a passkey.',
    'Approve with Face ID or Touch ID — it is saved in your iCloud Keychain.',
    'Keep a second sign-in method (authenticator or backup codes) for recovery.',
  ],
  'security-key': [
    'Buy two FIDO2 security keys from a reputable vendor (one is a spare).',
    'In the account’s security settings, add a “Security key”.',
    'Register both keys and store the spare somewhere safe.',
  ],
  authenticator: [
    'Install an authenticator app (iOS Passwords app, or a reputable authenticator).',
    'In the account’s security settings, choose Authenticator app and scan the QR code.',
    'Enter the 6-digit code to confirm, then turn off SMS if the service allows.',
  ],
};

export default function TwoFactorPlanner() {
  const { account: focus } = useLocalSearchParams<{ account?: string }>();
  const router = useRouter();
  const colors = useColors();
  const ws = useWorkspace();
  const upsertPlan = useSentinel((s) => s.upsertTwoFactorPlan);
  const removePlan = useSentinel((s) => s.removeTwoFactorPlan);
  const upsertAccount = useSentinel((s) => s.upsertAccount);
  const addPlanItem = useSentinel((s) => s.addPlanItem);
  const [open, setOpen] = useState<string | null>(focus ?? null);

  const candidates = ws.accounts
    .filter((a) => a.twoFactor !== 'passkey' && a.twoFactor !== 'security-key')
    .sort((a, b) => IMPORTANCE_ORDER[a.importance] - IMPORTANCE_ORDER[b.importance] || (TWO_FA_POINTS[a.twoFactor] ?? -1) - (TWO_FA_POINTS[b.twoFactor] ?? -1));
  const done = ws.accounts.filter((a) => a.twoFactor === 'passkey' || a.twoFactor === 'security-key');
  const planFor = (id: string) => ws.twoFactorPlan.find((p) => p.accountId === id);

  if (ws.accounts.length === 0) {
    return (
      <Screen>
        <EmptyState icon="lock" title="Add your accounts first" message="The planner orders your accounts by importance and current protection, then walks you through upgrading each one." action={{ label: 'Add an account', onPress: () => router.push('/account-form') }} />
      </Screen>
    );
  }

  const complete = (a: Account, target: TwoFactorMethod) => {
    Alert.alert(`Enabled ${twoFactorInfo[target].label}?`, `This updates ${a.service} in SENTINEL as a user-reported change. SENTINEL cannot verify it with ${a.service}.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Yes, it’s on',
        onPress: () => {
          const { id, createdAt: _c, updatedAt: _u, ...rest } = a;
          upsertAccount({ ...rest, id, twoFactor: target });
          removePlan(a.id);
          haptic.success();
          setOpen(null);
        },
      },
    ]);
  };

  return (
    <Screen>
      <Text variant="body" tone="textSecondary" style={{ marginTop: space.md }}>
        Start at the top: your most important accounts with the weakest sign-in protection. Each upgrade is a real change in your score once you confirm it.
      </Text>

      <Section title={`To upgrade (${candidates.length})`}>
        {candidates.length === 0 && (
          <Callout tone="success" icon="check.circle" title="Every account uses phishing-resistant sign-in">
            Excellent. Keep backup codes safe and review your accounts once a year.
          </Callout>
        )}
        <View style={{ gap: space.md }}>
          {candidates.map((a) => {
            const plan = planFor(a.id);
            const target = plan?.targetMethod ?? suggestedTarget(a);
            const expanded = open === a.id;
            const current = twoFactorInfo[a.twoFactor];
            const set = (patch: Partial<TwoFactorPlanEntry>) => upsertPlan({ accountId: a.id, targetMethod: target, backupCodesSaved: plan?.backupCodesSaved ?? false, scheduledFor: plan?.scheduledFor, ...patch });
            return (
              <Card key={a.id} onPress={expanded ? undefined : () => setOpen(a.id)} accessibilityLabel={`${a.service}, ${current.label}`}>
                <Row gap={space.md}>
                  <View style={{ flex: 1 }}>
                    <Text variant="headline">{a.service}</Text>
                    <Text variant="footnote" tone="textSecondary">
                      {importanceInfo[a.importance].label} · now: {current.short}
                      {plan?.scheduledFor ? ` · planned ${shortDate(plan.scheduledFor)}` : ''}
                    </Text>
                  </View>
                  <Pill
                    label={current.short}
                    fg={a.twoFactor === 'none' ? colors.danger : a.twoFactor === 'authenticator' ? colors.textSecondary : colors.warning}
                    bg={a.twoFactor === 'none' ? colors.dangerWash : a.twoFactor === 'authenticator' ? colors.fill : colors.warningWash}
                  />
                  {!expanded && <Icon name="chevron.right" size={13} color={colors.textTertiary} />}
                </Row>
                {expanded && (
                  <View style={{ marginTop: space.lg, gap: space.lg }}>
                    <View style={{ gap: space.sm }}>
                      <Text variant="subhead" weight="600">
                        Upgrade to
                      </Text>
                      <Row gap={space.sm} style={{ flexWrap: 'wrap' }}>
                        {TARGETS.filter((t) => t !== a.twoFactor).map((t) => (
                          <Chip key={t} label={twoFactorInfo[t].short} active={target === t} onPress={() => set({ targetMethod: t })} />
                        ))}
                      </Row>
                      <Text variant="footnote" tone="textSecondary">
                        {twoFactorInfo[target].detail} Not every service supports every method — check {a.service}’s security settings.
                      </Text>
                    </View>
                    <View style={{ gap: space.xs }}>
                      <Text variant="subhead" weight="600">
                        Steps
                      </Text>
                      {(STEPS[target] ?? []).map((s, i) => (
                        <Row key={s} align="flex-start" gap={space.sm}>
                          <Text variant="subhead" tone="textTertiary" style={{ width: 18 }}>
                            {i + 1}.
                          </Text>
                          <Text variant="subhead" style={{ flex: 1 }}>
                            {s}
                          </Text>
                        </Row>
                      ))}
                    </View>
                    <ListGroup>
                      <ToggleRow title="Backup codes saved" subtitle="In your password manager or printed and stored safely" value={plan?.backupCodesSaved ?? false} onChange={(v) => set({ backupCodesSaved: v })} last />
                    </ListGroup>
                    <Row gap={space.sm}>
                      <Button
                        size="small"
                        variant="secondary"
                        icon="calendar"
                        label={plan?.scheduledFor ? 'Planned — push back a week' : 'Plan for this week'}
                        onPress={() => {
                          const due = addDays(new Date().toISOString(), 7);
                          set({ scheduledFor: due });
                          if (!plan?.scheduledFor) addPlanItem(`Set up ${twoFactorInfo[target].short.toLowerCase()} on ${a.service}`, undefined, due);
                          haptic.success();
                        }}
                      />
                      <Button size="small" variant="plain" label="Collapse" onPress={() => setOpen(null)} />
                    </Row>
                    <Button label={`I’ve turned on ${twoFactorInfo[target].short}`} icon="check" onPress={() => complete(a, target)} />
                  </View>
                )}
              </Card>
            );
          })}
        </View>
      </Section>

      {done.length > 0 && (
        <Section title={`Phishing-resistant (${done.length})`}>
          <ListGroup>
            {done.map((a, i) => (
              <Row key={a.id} gap={space.sm} style={{ padding: space.md, borderBottomWidth: i === done.length - 1 ? 0 : 0.5, borderBottomColor: colors.separator }}>
                <Icon name="check.circle" size={18} color={colors.success} />
                <Text variant="body" style={{ flex: 1 }}>
                  {a.service}
                </Text>
                <Text variant="footnote" tone="textSecondary">
                  {twoFactorInfo[a.twoFactor].short}
                </Text>
              </Row>
            ))}
          </ListGroup>
        </Section>
      )}

      <Section>
        <Callout icon="info" title="Before you switch">
          Save backup codes first, and keep at least two ways to sign in to your email and Apple Account. Losing your only factor can lock you out for days.
        </Callout>
      </Section>
    </Screen>
  );
}
