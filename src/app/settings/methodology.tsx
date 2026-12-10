import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Callout, Card, EvidenceBadge, Icon, Meter, Row, Screen, Section, Text, iconFor, scoreColor } from '@/components/ui';
import { twoFactorInfo } from '@/data/catalog';
import { CATEGORY_META, type ControlStatus } from '@/engine';
import { TWO_FA_POINTS } from '@/engine/checks/accounts';
import { useAssessment } from '@/engine/hooks';
import { space, useColors } from '@/theme';

const STATUS: Record<ControlStatus, { label: string; icon: 'check.circle' | 'warning' | 'close.circle' | 'question' | 'minus' }> = {
  pass: { label: 'In place', icon: 'check.circle' },
  partial: { label: 'Partly', icon: 'warning' },
  fail: { label: 'Missing', icon: 'close.circle' },
  unknown: { label: 'Not sure', icon: 'question' },
  na: { label: 'N/A', icon: 'minus' },
};

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, ''));

export default function Methodology() {
  const colors = useColors();
  const a = useAssessment();
  const [open, setOpen] = useState<string | null>(null);
  const scored = a.categories.filter((c) => c.score !== null);
  const totalWeight = scored.reduce((s, c) => s + c.weight, 0);

  const statusColor = (s: ControlStatus) =>
    s === 'pass' ? colors.success : s === 'partial' ? colors.warning : s === 'fail' ? colors.danger : colors.textTertiary;

  return (
    <Screen>
      <Text variant="body" style={{ marginTop: space.md }}>
        Your score is a weighted average of security practices you have in place. Every point comes from a specific control listed below — there is nothing hidden.
      </Text>

      <Section title="The rules">
        <Card style={{ gap: space.md }}>
          {[
            ['1', 'Controls earn points', 'Each practice (e.g. “2FA on your email”) is worth points. Partial measures earn partial credit — an SMS code earns less than a passkey.'],
            ['2', 'Important accounts count more', 'Account controls are multiplied by importance: critical ×3, high ×2, standard ×1.'],
            ['3', '“Not sure” is neutral', 'Unanswered checks are worth 0 of 0 points. They don’t lower your score, but they lower coverage — how much of the picture SENTINEL can see.'],
            ['4', 'Categories are weighted', 'Accounts 35%, Devices 25%, Breach exposure 20%, Privacy & preparedness 20%. Categories with no data are left out and the remaining weights are rescaled.'],
            ['5', 'Only real changes move it', 'Lessons, streaks and time in the app never change your score. It moves only when a control changes.'],
            ['6', 'Little data = early estimate', 'Until at least 8 checks are answered across two or more categories (and 30% coverage), the score is labelled “Early estimate” instead of Strong, Good or Fair.'],
          ].map(([n, t, d]) => (
            <Row key={n} align="flex-start" gap={space.md}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.accentWash, alignItems: 'center', justifyContent: 'center' }}>
                <Text variant="footnote" tone="accent" weight="700">
                  {n}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="headline">{t}</Text>
                <Text variant="subhead" tone="textSecondary">
                  {d}
                </Text>
              </View>
            </Row>
          ))}
        </Card>
      </Section>

      <Section title="Evidence labels" caption="Every finding says where its information came from.">
        <Card style={{ gap: space.md }}>
          {(['verified', 'user-reported', 'estimated', 'unavailable'] as const).map((e) => (
            <Row key={e} align="flex-start" gap={space.md}>
              <EvidenceBadge source={e} />
              <Text variant="footnote" tone="textSecondary" style={{ flex: 1 }}>
                {
                  {
                    verified: 'Checked automatically by SENTINEL on this device, or returned by a named external service.',
                    'user-reported': 'You told SENTINEL. It cannot confirm settings in other apps or services.',
                    estimated: 'Inferred from other facts — e.g. an iPhone with a passcode is encrypted by design.',
                    unavailable: 'A check could not run (offline, service down). It does not count against you.',
                  }[e]
                }
              </Text>
            </Row>
          ))}
        </Card>
      </Section>

      <Section title="Second-factor credit" caption="Share of the 2FA points each method earns.">
        <Card style={{ gap: space.sm }}>
          {(['passkey', 'security-key', 'authenticator', 'sms', 'email', 'none'] as const).map((m) => (
            <Row key={m}>
              <Text variant="subhead" style={{ flex: 1 }}>
                {twoFactorInfo[m].label}
              </Text>
              <Text variant="subhead" tone="textSecondary" tabular>
                {Math.round((TWO_FA_POINTS[m] ?? 0) * 100)}%
              </Text>
            </Row>
          ))}
        </Card>
      </Section>

      <Section title="Your score, line by line" caption={a.score === null ? 'Add accounts or devices to see the calculation.' : `Overall ${Math.round(a.score)} · coverage ${Math.round(a.coverage * 100)}%`}>
        <View style={{ gap: space.md }}>
          {a.categories.map((c) => {
            const meta = CATEGORY_META[c.id];
            const controls = a.controls.filter((k) => k.category === c.id && k.status !== 'na');
            const expanded = open === c.id;
            const effWeight = c.score !== null && totalWeight ? (c.weight / totalWeight) * 100 : 0;
            return (
              <Card key={c.id}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setOpen(expanded ? null : c.id)}>
                  <Row gap={space.md}>
                    <Icon name={iconFor(meta.icon)} size={20} color={colors.accent} />
                    <View style={{ flex: 1 }}>
                      <Text variant="headline">{c.label}</Text>
                      <Text variant="caption" tone="textSecondary">
                        {c.score === null
                          ? `No data · weight ${meta.weight}% (redistributed)`
                          : `${fmt(Math.round(c.earned * 100) / 100)} of ${fmt(Math.round(c.possible * 100) / 100)} points · counts ${Math.round(effWeight)}% of total`}
                      </Text>
                    </View>
                    <Text variant="title3" tabular style={{ color: scoreColor(colors, c.score) }}>
                      {c.score === null ? '—' : Math.round(c.score)}
                    </Text>
                  </Row>
                  <View style={{ marginTop: space.sm }}>
                    <Meter value={c.score} color={scoreColor(colors, c.score)} />
                  </View>
                  <Text variant="caption" tone="accent" style={{ marginTop: space.sm }}>
                    {expanded ? 'Hide controls' : `Show ${controls.length} control${controls.length === 1 ? '' : 's'}`}
                  </Text>
                </Pressable>
                {expanded && (
                  <View style={{ marginTop: space.md, gap: space.sm }}>
                    {controls.length === 0 && (
                      <Text variant="footnote" tone="textSecondary">
                        Nothing recorded in this category yet.
                      </Text>
                    )}
                    {controls.map((k) => (
                      <Row key={k.id} align="flex-start" gap={space.sm}>
                        <Icon name={STATUS[k.status].icon} size={15} color={statusColor(k.status)} style={{ marginTop: 2 }} />
                        <View style={{ flex: 1 }}>
                          <Text variant="footnote">
                            {k.entity ? `${k.entity}: ` : ''}
                            {k.label}
                          </Text>
                          <Text variant="caption" tone="textTertiary">
                            {STATUS[k.status].label} · {k.evidence.replace('-', ' ')}
                          </Text>
                        </View>
                        <Text variant="footnote" tone="textSecondary" tabular>
                          {fmt(Math.round(k.earned * 100) / 100)}/{fmt(Math.round(k.possible * 100) / 100)}
                        </Text>
                      </Row>
                    ))}
                  </View>
                )}
              </Card>
            );
          })}
        </View>
      </Section>

      <Section title="Bands">
        <Card style={{ gap: space.xs }}>
          {[
            ['85–100', 'Strong'],
            ['70–84', 'Good'],
            ['45–69', 'Fair'],
            ['0–44', 'Needs attention'],
          ].map(([r, l]) => (
            <Row key={r}>
              <Text variant="subhead" tabular style={{ width: 80 }}>
                {r}
              </Text>
              <Text variant="subhead" tone="textSecondary">
                {l}
              </Text>
            </Row>
          ))}
        </Card>
      </Section>

      <Section>
        <Callout icon="info" title="What a score can’t tell you">
          No score can prove you are safe. SENTINEL measures common, well-understood protections against the most frequent attacks on individuals. It cannot see inside other apps or services, and a high score doesn’t make you immune to a targeted attack.
        </Callout>
      </Section>
    </Screen>
  );
}
