import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import {
  AnswerButtons,
  Callout,
  Chip,
  OptionList,
  Section,
  Text,
  TextField,
  ToggleRow,
  ListGroup,
  iconFor,
} from '@/components/ui';
import { accountCategories, importanceInfo, twoFactorInfo } from '@/data/catalog';
import { nowIso } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { useSentinel, useWorkspace } from '@/store';
import type { AccountCategory, Importance, Tri, TwoFactorMethod } from '@/store/types';
import { space, useColors } from '@/theme';

const SUGGESTIONS: { service: string; category: AccountCategory; importance: Importance }[] = [
  { service: 'Gmail', category: 'email', importance: 'critical' },
  { service: 'Outlook', category: 'email', importance: 'critical' },
  { service: 'iCloud Mail', category: 'email', importance: 'critical' },
  { service: 'Apple Account', category: 'identity', importance: 'critical' },
  { service: 'Google Account', category: 'identity', importance: 'critical' },
  { service: 'Password manager', category: 'identity', importance: 'critical' },
  { service: 'Bank', category: 'finance', importance: 'critical' },
  { service: 'PayPal', category: 'finance', importance: 'high' },
  { service: 'Amazon', category: 'shopping', importance: 'high' },
  { service: 'Instagram', category: 'social', importance: 'high' },
  { service: 'Facebook', category: 'social', importance: 'high' },
  { service: 'WhatsApp', category: 'social', importance: 'high' },
  { service: 'Dropbox', category: 'cloud', importance: 'high' },
  { service: 'LinkedIn', category: 'work', importance: 'standard' },
];

const TF_ORDER: TwoFactorMethod[] = ['passkey', 'security-key', 'authenticator', 'sms', 'email', 'none', 'unknown'];

const TRI_OPTIONS = [
  { value: 'yes' as const, label: 'Yes', tone: 'success' as const },
  { value: 'no' as const, label: 'No', tone: 'danger' as const },
  { value: 'unknown' as const, label: 'Not sure', tone: 'neutral' as const },
];

export default function AccountForm() {
  const params = useLocalSearchParams<{ id?: string; category?: AccountCategory }>();
  const router = useRouter();
  const colors = useColors();
  const ws = useWorkspace();
  const upsert = useSentinel((s) => s.upsertAccount);
  const existing = ws.accounts.find((a) => a.id === params.id);

  const [service, setService] = useState(existing?.service ?? '');
  const [category, setCategory] = useState<AccountCategory>(existing?.category ?? params.category ?? 'other');
  const [login, setLogin] = useState(existing?.login ?? '');
  const [importance, setImportance] = useState<Importance>(existing?.importance ?? (params.category === 'email' ? 'critical' : 'high'));
  const [twoFactor, setTwoFactor] = useState<TwoFactorMethod>(existing?.twoFactor ?? 'unknown');
  const [passwordManager, setPasswordManager] = useState<Tri>(existing?.passwordManager ?? 'unknown');
  const [recovery, setRecovery] = useState<Tri>(existing?.recovery ?? 'unknown');
  const [reviewedNow, setReviewedNow] = useState(false);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const name = service.trim();
    if (!name) {
      setError('Enter the service name.');
      return;
    }
    if (ws.accounts.some((a) => a.id !== existing?.id && a.service.toLowerCase() === name.toLowerCase() && (a.login ?? '') === login.trim())) {
      setError('You already added this account.');
      return;
    }
    const id = upsert({
      id: existing?.id,
      service: name,
      category,
      login: login.trim() || undefined,
      importance,
      twoFactor,
      passwordManager,
      recovery,
      lastReviewedAt: reviewedNow ? nowIso() : existing?.lastReviewedAt,
      notes: notes.trim() || undefined,
    });
    haptic.success();
    if (existing) router.back();
    else router.replace({ pathname: '/accounts/[id]', params: { id } });
  };

  const headerBtn = (label: string, onPress: () => void, bold?: boolean) => (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button">
      <Text variant="body" tone="accent" weight={bold ? '600' : '400'}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: space.lg, paddingBottom: 80 }}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
    >
      <Stack.Screen
        options={{
          title: existing ? 'Edit Account' : 'Add Account',
          headerLeft: () => headerBtn('Cancel', () => router.back()),
          headerRight: () => headerBtn('Save', save, true),
        }}
      />

      <Callout icon="lock" tone="accent">
        Never enter a password here. SENTINEL only records how an account is protected.
      </Callout>

      <View style={{ marginTop: space.xl, gap: space.md }}>
        <TextField
          label="Service"
          placeholder="e.g. Gmail, Chase, Instagram"
          value={service}
          onChangeText={(t) => {
            setService(t);
            setError(null);
          }}
          error={error ?? undefined}
          autoCapitalize="words"
          autoCorrect={false}
          maxLength={80}
          returnKeyType="next"
        />
        {!existing && !service && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {SUGGESTIONS.map((s) => (
              <Chip
                key={s.service}
                label={s.service}
                onPress={() => {
                  setService(s.service);
                  setCategory(s.category);
                  setImportance(s.importance);
                }}
              />
            ))}
          </View>
        )}
        <TextField
          label="Login email or username (optional)"
          placeholder="Used to link breach results"
          value={login}
          onChangeText={setLogin}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="none"
          autoComplete="off"
          maxLength={254}
          hint="Stays on this device. Lets SENTINEL connect breach results to this account."
        />
      </View>

      <Section title="Category">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {(Object.keys(accountCategories) as AccountCategory[]).map((c) => (
            <Chip key={c} label={accountCategories[c].label} icon={iconFor(accountCategories[c].icon)} active={category === c} onPress={() => setCategory(c)} />
          ))}
        </View>
      </Section>

      <Section title="Importance" caption="Higher importance gives this account more weight in your score.">
        <OptionList
          options={(['critical', 'high', 'standard'] as Importance[]).map((v) => ({ value: v, label: importanceInfo[v].label, detail: importanceInfo[v].detail }))}
          value={importance}
          onChange={setImportance}
        />
      </Section>

      <Section title="Two-step verification" caption="Choose the strongest method that is turned on.">
        <OptionList options={TF_ORDER.map((v) => ({ value: v, label: twoFactorInfo[v].label, detail: twoFactorInfo[v].detail }))} value={twoFactor} onChange={setTwoFactor} />
      </Section>

      <Section title="Password" caption="Is the password unique to this account and stored in a password manager (or replaced by a passkey)?">
        <AnswerButtons options={TRI_OPTIONS} value={passwordManager} onChange={(v) => setPasswordManager(v ?? 'unknown')} />
      </Section>

      <Section title="Recovery" caption="Are the recovery email and phone current, and backup codes saved if offered?">
        <AnswerButtons options={TRI_OPTIONS} value={recovery} onChange={(v) => setRecovery(v ?? 'unknown')} />
      </Section>

      <Section title="Review">
        <ListGroup>
          <ToggleRow
            title="I reviewed this account today"
            subtitle="Signed-in devices, connected apps and recent activity"
            value={reviewedNow}
            onChange={setReviewedNow}
            last
          />
        </ListGroup>
      </Section>

      <Section title="Notes">
        <TextField
          placeholder="Optional — e.g. where backup codes are kept (never the codes themselves)"
          value={notes}
          onChangeText={setNotes}
          multiline
          maxLength={2000}
          style={{ minHeight: 80, textAlignVertical: 'top' }}
        />
      </Section>
    </ScrollView>
  );
}
