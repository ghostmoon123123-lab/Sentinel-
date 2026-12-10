import { Stack, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { ReputationReportView } from '@/components/reputation-report';
import { Button, Callout, Row, Screen, Text, TextField } from '@/components/ui';
import { haptic } from '@/lib/haptics';
import { checkWebsite, type ReputationReport } from '@/services/domain-intel';
import { space } from '@/theme';

export default function WebsiteCheck() {
  const params = useLocalSearchParams<{ url?: string }>();
  const [input, setInput] = useState(params.url ?? '');
  const [busy, setBusy] = useState(Boolean(params.url));
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ReputationReport | null>(null);

  const run = (value = input) => {
    setBusy(true);
    setError(null);
    void execute(value);
  };

  // State is only updated after the network work, never synchronously.
  const execute = async (value: string) => {
    try {
      const r = await checkWebsite(value);
      setReport(r);
      if (r.verdict.level === 'high-risk') haptic.warning();
      else haptic.success();
    } catch (e) {
      setReport(null);
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (params.url) void execute(params.url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Website Check', headerLargeTitleEnabled: false }} />
      <Text variant="subhead" tone="textSecondary" style={{ marginBottom: space.md }}>
        Paste a link from a message or email before you open it. SENTINEL inspects the address and asks public registries — it does not load the page.
      </Text>
      <TextField
        placeholder="https://example.com/login"
        value={input}
        onChangeText={(t) => {
          setInput(t);
          setError(null);
        }}
        error={error ?? undefined}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        returnKeyType="go"
        onSubmitEditing={() => run()}
        accessibilityLabel="Website address"
      />
      <Row gap={space.sm} style={{ marginTop: space.md }}>
        <Button label="Check" icon="search" onPress={() => run()} loading={busy} disabled={!input.trim()} style={{ flex: 1 }} />
        <Button
          label="Paste"
          icon="copy"
          variant="secondary"
          onPress={async () => {
            const text = await Clipboard.getStringAsync();
            if (text) {
              setInput(text.trim());
              void run(text.trim());
            }
          }}
        />
      </Row>
      {report && (
        <View style={{ marginTop: space.xxl }}>
          <ReputationReportView report={report} />
        </View>
      )}
      {!report && !busy && (
        <View style={{ marginTop: space.xxl }}>
          <Callout icon="info" title="Tip">
            The safest way to visit a company’s site is to type its address yourself or use its app — not to follow a link you were sent.
          </Callout>
        </View>
      )}
    </Screen>
  );
}
