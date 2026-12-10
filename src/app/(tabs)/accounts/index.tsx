import { Stack, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { accountStatus } from '@/components/account-status';
import { GlobalHeaderButtons, HeaderButton } from '@/components/header-buttons';
import {
  Button,
  Callout,
  Card,
  EmptyState,
  ListGroup,
  ListRow,
  Meter,
  Row,
  Screen,
  Section,
  StatTile,
  Text,
  TextField,
  iconFor,
  scoreColor,
} from '@/components/ui';
import { accountCategories, importanceInfo } from '@/data/catalog';
import { useAssessment } from '@/engine/hooks';
import { useWorkspace } from '@/store';
import type { Importance } from '@/store/types';
import { space, useColors } from '@/theme';

const ORDER: Importance[] = ['critical', 'high', 'standard'];

export default function AccountsScreen() {
  const router = useRouter();
  const colors = useColors();
  const ws = useWorkspace();
  const a = useAssessment();
  const [query, setQuery] = useState('');
  const cat = a.categories.find((c) => c.id === 'accounts')!;

  const stats = useMemo(() => {
    const total = ws.accounts.length;
    const twoFa = ws.accounts.filter((x) => x.twoFactor !== 'none' && x.twoFactor !== 'unknown').length;
    const strong = ws.accounts.filter((x) => x.twoFactor === 'passkey' || x.twoFactor === 'security-key' || x.twoFactor === 'authenticator').length;
    const managed = ws.accounts.filter((x) => x.passwordManager === 'yes').length;
    return { total, twoFa, strong, managed };
  }, [ws.accounts]);

  const filtered = ws.accounts.filter((x) => !query || x.service.toLowerCase().includes(query.toLowerCase()));

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Accounts',
          headerRight: () => (
            <Row gap={space.md}>
              <HeaderButton icon="plus" label="Add account" onPress={() => router.push('/account-form')} />
              <GlobalHeaderButtons />
            </Row>
          ),
        }}
      />

      {ws.accounts.length === 0 ? (
        <>
          <EmptyState
            icon="accounts"
            title="Protect what matters most"
            message="List your important accounts and how each one is protected. SENTINEL never asks for passwords — it helps you find missing two-step verification, reused passwords and stale recovery options."
            action={{ label: 'Add your first account', onPress: () => router.push({ pathname: '/account-form', params: { category: 'email' } }) }}
          />
          <View style={{ marginTop: space.lg }}>
            <Callout icon="lock" title="Stored only on this iPhone">
              Your account list is encrypted on-device with a key held in the iOS Keychain. It is never uploaded.
            </Callout>
          </View>
        </>
      ) : (
        <>
          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="subhead" weight="600">
                Account protection
              </Text>
              <Text variant="subhead" weight="600" tabular style={{ color: scoreColor(colors, cat.score === null ? null : Math.round(cat.score)) }}>
                {cat.score === null ? '—' : Math.round(cat.score)}
              </Text>
            </Row>
            <View style={{ marginTop: space.sm }}>
              <Meter value={cat.score} />
            </View>
            <Row gap={space.sm} style={{ marginTop: space.md }}>
              <StatTile value={`${stats.twoFa}/${stats.total}`} label="Two-step on" />
              <StatTile value={`${stats.strong}/${stats.total}`} label="Strong method" />
              <StatTile value={`${stats.managed}/${stats.total}`} label="Managed passwords" />
            </Row>
          </Card>

          {ws.accounts.length > 6 && (
            <View style={{ marginTop: space.lg }}>
              <TextField placeholder="Search accounts" value={query} onChangeText={setQuery} autoCorrect={false} accessibilityLabel="Search accounts" />
            </View>
          )}

          {ORDER.map((imp) => {
            const list = filtered.filter((x) => x.importance === imp).sort((p, q) => p.service.localeCompare(q.service));
            if (!list.length) return null;
            return (
              <Section key={imp} title={importanceInfo[imp].label} caption={importanceInfo[imp].detail}>
                <ListGroup>
                  {list.map((acct, i) => {
                    const st = accountStatus(acct, colors);
                    return (
                      <ListRow
                        key={acct.id}
                        icon={iconFor(accountCategories[acct.category].icon)}
                        iconColor={st.color}
                        iconBackground={colors.fill}
                        title={acct.service}
                        subtitle={st.text}
                        href={{ pathname: '/accounts/[id]', params: { id: acct.id } }}
                        last={i === list.length - 1}
                      />
                    );
                  })}
                </ListGroup>
              </Section>
            );
          })}

          <View style={{ marginTop: space.xxl, gap: space.sm }}>
            <Button label="Add account" icon="plus" variant="tinted" onPress={() => router.push('/account-form')} />
            <Button label="Plan two-step verification" icon="calendar" variant="secondary" onPress={() => router.push('/tools/two-factor')} />
          </View>
        </>
      )}
    </Screen>
  );
}
