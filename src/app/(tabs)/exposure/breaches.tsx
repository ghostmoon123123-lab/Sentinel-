import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { Button, Callout, Card, Icon, Row, Section, Text } from '@/components/ui';
import { shortDate } from '@/lib/dates';
import { recentBreaches, type CatalogBreach } from '@/services/breach';
import { maxContentWidth, space, useColors } from '@/theme';

const DATA_CLASS_GUIDE: { match: RegExp; label: string; meaning: string }[] = [
  { match: /password/i, label: 'Passwords', meaning: 'Change it on that site and anywhere you reused it. Hashed passwords can still be cracked if they were weak.' },
  { match: /security question/i, label: 'Security questions', meaning: 'Change answers wherever you reused them; use random answers stored in a password manager.' },
  { match: /phone/i, label: 'Phone numbers', meaning: 'Expect more scam texts and calls; consider a carrier PIN against SIM swaps.' },
  { match: /address/i, label: 'Physical addresses', meaning: 'Be alert to delivery scams and targeted mail fraud.' },
  { match: /date of birth/i, label: 'Dates of birth', meaning: 'Often used for identity verification — consider a credit freeze if combined with other identifiers.' },
];

export default function BreachFeed() {
  const colors = useColors();
  const [items, setItems] = useState<CatalogBreach[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const load = async () => {
    try {
      const data = await recentBreaches(30);
      setItems(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message || 'Could not load the breach feed.');
    }
  };

  useEffect(() => {
    let live = true;
    recentBreaches(30)
      .then((data) => live && setItems(data))
      .catch((e: Error) => live && setError(e.message || 'Could not load the breach feed.'));
    return () => {
      live = false;
    };
  }, []);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: space.lg, paddingBottom: 120, alignItems: 'center' }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
    >
      <Stack.Screen options={{ title: 'Recent Breaches', headerLargeTitleEnabled: false }} />
      <View style={{ width: '100%', maxWidth: maxContentWidth }}>
        <Text variant="subhead" tone="textSecondary">
          Breaches most recently added to Have I Been Pwned’s public catalogue. Use it to spot services you use — then check your own address on the Exposure tab.
        </Text>

        <Section title="Latest">
          {!items && !error && <ActivityIndicator style={{ marginTop: space.xl }} />}
          {error && (
            <Callout tone="warning" icon="warning" title="Feed unavailable">
              {`${error} You may be offline.`}
            </Callout>
          )}
          {error && <Button label="Try again" variant="secondary" size="medium" onPress={load} style={{ marginTop: space.md }} />}
          {items && (
            <View style={{ gap: space.sm }}>
              {items.map((b) => {
                const expanded = open === b.Name;
                return (
                  <Card key={b.Name}>
                    <Pressable onPress={() => setOpen(expanded ? null : b.Name)} accessibilityRole="button" accessibilityLabel={`${b.Title} breach`}>
                      <Row align="flex-start" gap={space.md}>
                        <View style={{ flex: 1 }}>
                          <Text variant="headline">{b.Title}</Text>
                          <Text variant="footnote" tone="textSecondary">
                            {[b.Domain, `breached ${shortDate(b.BreachDate)}`, `${b.PwnCount.toLocaleString()} accounts`].filter(Boolean).join(' · ')}
                          </Text>
                        </View>
                        <Icon name="chevron.right" size={12} color={colors.textTertiary} style={{ transform: [{ rotate: expanded ? '90deg' : '0deg' }], marginTop: 6 }} />
                      </Row>
                    </Pressable>
                    <Text variant="caption" tone="textSecondary" style={{ marginTop: space.sm }}>
                      {b.DataClasses.join(' · ')}
                    </Text>
                    {expanded && (
                      <Text variant="footnote" style={{ marginTop: space.sm }}>
                        {b.Description}
                      </Text>
                    )}
                  </Card>
                );
              })}
            </View>
          )}
        </Section>

        <Section title="What exposed data means">
          <Card>
            {DATA_CLASS_GUIDE.map((g, i) => (
              <View key={g.label} style={{ marginBottom: i < DATA_CLASS_GUIDE.length - 1 ? space.md : 0 }}>
                <Text variant="subhead" weight="600">
                  {g.label}
                </Text>
                <Text variant="footnote" tone="textSecondary">
                  {g.meaning}
                </Text>
              </View>
            ))}
          </Card>
        </Section>
        <Text variant="caption" tone="textTertiary" style={{ marginTop: space.lg }}>
          Source: haveibeenpwned.com public breach catalogue (CC BY 4.0). Sensitive breaches are not shown.
        </Text>
      </View>
    </ScrollView>
  );
}
