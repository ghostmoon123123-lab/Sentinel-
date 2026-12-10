import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, View } from 'react-native';

import { HeaderButton } from '@/components/header-buttons';
import { RecommendationCard } from '@/components/recommendation-card';
import {
  Button,
  Callout,
  Card,
  EmptyState,
  IconBadge,
  ListGroup,
  ListRow,
  Row,
  Screen,
  Section,
  Text,
  iconFor,
} from '@/components/ui';
import { accountCategories, importanceInfo, twoFactorInfo } from '@/data/catalog';
import { useAssessment } from '@/engine/hooks';
import { relativeTime } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { maskEmail } from '@/lib/validation';
import { useSentinel, useWorkspace } from '@/store';
import { space, useColors } from '@/theme';

const TRI = { yes: 'Yes', no: 'No', unknown: 'Not sure' };

export default function AccountDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const ws = useWorkspace();
  const a = useAssessment();
  const markReviewed = useSentinel((s) => s.markAccountReviewed);
  const remove = useSentinel((s) => s.deleteAccount);
  const acct = ws.accounts.find((x) => x.id === id);

  if (!acct) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Account' }} />
        <EmptyState icon="accounts" title="Account not found" message="It may have been removed." action={{ label: 'Back', onPress: () => router.back() }} />
      </Screen>
    );
  }

  const recs = a.open.filter((r) => r.entity?.type === 'account' && r.entity.id === acct.id);
  const controls = a.controls.filter((c) => c.id.startsWith(`acct:${acct.id}:`));
  const earned = controls.reduce((s, c) => s + c.earned, 0);
  const possible = controls.reduce((s, c) => s + c.possible, 0);
  const tf = twoFactorInfo[acct.twoFactor];
  const tfColor = tf.strength === 'strong' ? colors.success : tf.strength === 'good' ? colors.accent : tf.strength === 'weak' ? colors.warning : tf.strength === 'none' ? colors.danger : colors.textTertiary;

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: acct.service,
          headerLargeTitleEnabled: false,
          headerRight: () => <HeaderButton icon="edit" label="Edit account" onPress={() => router.push({ pathname: '/account-form', params: { id: acct.id } })} />,
        }}
      />
      <Card>
        <Row gap={space.md}>
          <IconBadge name={iconFor(accountCategories[acct.category].icon)} color={colors.accent} background={colors.accentWash} size={48} />
          <View style={{ flex: 1 }}>
            <Text variant="title3">{acct.service}</Text>
            <Text variant="footnote" tone="textSecondary">
              {accountCategories[acct.category].label} · {importanceInfo[acct.importance].label} importance
            </Text>
            {acct.login && (
              <Text variant="footnote" tone="textTertiary">
                {acct.login.includes('@') ? maskEmail(acct.login) : acct.login}
              </Text>
            )}
          </View>
          {possible > 0 && (
            <View style={{ alignItems: 'flex-end' }}>
              <Text variant="title2" tabular>
                {Math.round((earned / possible) * 100)}
              </Text>
              <Text variant="caption" tone="textTertiary">
                protection
              </Text>
            </View>
          )}
        </Row>
      </Card>

      <Section title="Protection">
        <ListGroup footer="All values are reported by you. SENTINEL cannot sign in to or inspect your accounts.">
          <ListRow title="Two-step verification" subtitle={tf.detail} value={tf.short} accessory={<View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: tfColor, marginLeft: space.sm }} />} />
          <ListRow title="Unique password in a password manager" value={TRI[acct.passwordManager]} />
          <ListRow title="Recovery options current" value={TRI[acct.recovery]} />
          <ListRow title="Last security review" value={acct.lastReviewedAt ? relativeTime(acct.lastReviewedAt) : 'Never'} last />
        </ListGroup>
      </Section>

      {acct.notes ? (
        <Section title="Notes">
          <Card>
            <Text variant="subhead">{acct.notes}</Text>
          </Card>
        </Section>
      ) : null}

      <Section title={recs.length ? 'Recommendations' : 'Status'}>
        {recs.length ? (
          recs.map((r) => <RecommendationCard key={r.id} rec={r} compact />)
        ) : (
          <Callout tone="success" icon="shield.check" title="No open recommendations">
            This account follows every practice SENTINEL checks for its importance level.
          </Callout>
        )}
      </Section>

      <View style={{ gap: space.sm, marginTop: space.xxl }}>
        <Button
          label="Mark security review done"
          icon="check"
          variant="tinted"
          onPress={() => {
            markReviewed(acct.id);
            haptic.success();
          }}
        />
        <Text variant="caption" tone="textTertiary" align="center">
          Review signed-in devices, connected apps and recovery options, then tap above.
        </Text>
        <Button
          label="Delete account"
          variant="destructive"
          size="medium"
          style={{ marginTop: space.lg }}
          onPress={() =>
            Alert.alert(`Delete ${acct.service}?`, 'This removes it from SENTINEL only. Your actual account is not affected.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () => {
                  remove(acct.id);
                  router.back();
                },
              },
            ])
          }
        />
      </View>
    </Screen>
  );
}
