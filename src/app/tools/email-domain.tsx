import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Callout, Card, Chip, EvidenceBadge, Icon, Row, Screen, Section, Text, TextField } from '@/components/ui';
import { haptic } from '@/lib/haptics';
import { describeError } from '@/lib/logger';
import { emailDomain, parseWebTarget } from '@/lib/validation';
import { emailAuthPosture, type EmailAuthPosture } from '@/services/domain-intel';
import { useWorkspace } from '@/store';
import { space, useColors } from '@/theme';

type Level = 'ok' | 'warning' | 'danger' | 'info';

function toDomain(input: string): string | null {
  const v = input.trim().toLowerCase();
  if (!v) return null;
  if (v.includes('@')) return emailDomain(v) || null;
  const t = parseWebTarget(v);
  return t && !t.isIp ? t.host.replace(/^www\./, '') : null;
}

function rows(p: EmailAuthPosture): { title: string; level: Level; value: string; detail: string }[] {
  return [
    {
      title: 'Receives email (MX)',
      level: p.mx.length ? 'ok' : 'info',
      value: p.mx.length ? p.mx.slice(0, 2).join(', ') : 'No mail servers',
      detail: p.mx.length ? 'The domain has mail servers configured.' : 'This domain does not receive email. If a message claims to come from it, that alone is suspicious.',
    },
    {
      title: 'Sender policy (SPF)',
      level: !p.spf ? 'danger' : p.spfPolicy === 'hard-fail' ? 'ok' : p.spfPolicy === 'soft-fail' ? 'ok' : p.spfPolicy === 'pass-all' ? 'danger' : 'warning',
      value: !p.spf ? 'Missing' : { 'hard-fail': 'Strict (-all)', 'soft-fail': 'Soft-fail (~all)', 'pass-all': 'Allows anyone (+all)', neutral: 'Neutral', none: 'Missing' }[p.spfPolicy ?? 'none'],
      detail: !p.spf
        ? 'Without SPF, receiving servers can’t tell which servers may send mail for this domain.'
        : p.spfPolicy === 'pass-all'
          ? '“+all” authorises every server on the internet — it defeats the purpose of SPF.'
          : 'Lists the servers allowed to send mail for this domain.',
    },
    {
      title: 'Anti-spoofing policy (DMARC)',
      level: !p.dmarc ? 'danger' : p.dmarcPolicy === 'reject' ? 'ok' : p.dmarcPolicy === 'quarantine' ? 'ok' : 'warning',
      value: !p.dmarc ? 'Missing' : p.dmarcPolicy === 'reject' ? 'Reject' : p.dmarcPolicy === 'quarantine' ? 'Quarantine' : 'Monitor only (p=none)',
      detail: !p.dmarc
        ? 'Nothing tells receivers what to do with forged mail from this domain, so spoofed messages may reach inboxes.'
        : p.dmarcPolicy === 'none'
          ? 'Forged mail is reported but still delivered. Moving to quarantine or reject blocks impersonation.'
          : 'Forged mail claiming to be from this domain is filtered or rejected by major providers.',
    },
    {
      title: 'Signed DNS (DNSSEC)',
      level: p.dnssec ? 'ok' : 'info',
      value: p.dnssec ? 'Validated' : 'Not signed',
      detail: p.dnssec ? 'DNS answers for this domain are cryptographically signed.' : 'Optional extra protection against DNS tampering. Many large domains don’t use it.',
    },
  ];
}

export default function EmailDomainCheck() {
  const params = useLocalSearchParams<{ domain?: string }>();
  const colors = useColors();
  const ws = useWorkspace();
  const [input, setInput] = useState(params.domain ?? '');
  const [busy, setBusy] = useState(Boolean(params.domain));
  const [result, setResult] = useState<EmailAuthPosture | null>(null);
  const [error, setError] = useState<string | null>(null);
  const suggestions = useMemo(() => [...new Set(ws.emails.map((e) => emailDomain(e.email)).filter(Boolean))].slice(0, 6), [ws.emails]);

  const run = (raw = input) => {
    const domain = toDomain(raw);
    setError(null);
    if (!domain) {
      setError('Enter a domain like example.com, or an email address.');
      return;
    }
    setBusy(true);
    setResult(null);
    void execute(domain);
  };

  // State is only updated after the lookup completes.
  const execute = async (domain: string | null) => {
    if (!domain) {
      setBusy(false);
      return;
    }
    try {
      const r = await emailAuthPosture(domain);
      setResult(r);
      setError(null);
      haptic.success();
    } catch (e) {
      setError(`Couldn’t look up ${domain}. ${describeError(e)}`);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (params.domain) void execute(toDomain(params.domain));
  }, [params.domain]);

  const levelColor = (l: Level) => (l === 'ok' ? colors.success : l === 'warning' ? colors.warning : l === 'danger' ? colors.danger : colors.textSecondary);
  const levelIcon = (l: Level) => (l === 'ok' ? 'check.circle' : l === 'info' ? 'info' : 'warning') as 'check.circle' | 'info' | 'warning';

  return (
    <Screen>
      <Text variant="body" tone="textSecondary" style={{ marginTop: space.md }}>
        See how well a domain protects against forged email that pretends to come from it. Useful for your own domain, your employer, or a sender you’re unsure about.
      </Text>
      <View style={{ marginTop: space.lg, gap: space.md }}>
        <TextField value={input} onChangeText={setInput} placeholder="example.com or name@example.com" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" returnKeyType="search" onSubmitEditing={() => run()} accessibilityLabel="Domain or email address" />
        {suggestions.length > 0 && (
          <Row gap={space.sm} style={{ flexWrap: 'wrap' }}>
            {suggestions.map((d) => (
              <Chip
                key={d}
                label={d}
                onPress={() => {
                  setInput(d);
                  run(d);
                }}
              />
            ))}
          </Row>
        )}
        <Button label="Check domain" icon="search" loading={busy} onPress={() => run()} />
      </View>

      {error && (
        <View style={{ marginTop: space.lg }}>
          <Callout tone="warning" icon="warning">
            {error}
          </Callout>
        </View>
      )}

      {result && (
        <Section title={result.domain}>
          <Card style={{ gap: space.lg }}>
            {rows(result).map((r) => (
              <Row key={r.title} align="flex-start" gap={space.md}>
                <Icon name={levelIcon(r.level)} size={18} color={levelColor(r.level)} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Row>
                    <Text variant="headline" style={{ flex: 1 }}>
                      {r.title}
                    </Text>
                    <Text variant="subhead" weight="600" style={{ color: levelColor(r.level) }}>
                      {r.value}
                    </Text>
                  </Row>
                  <Text variant="footnote" tone="textSecondary">
                    {r.detail}
                  </Text>
                </View>
              </Row>
            ))}
          </Card>
          <Row gap={space.sm} style={{ marginTop: space.md }}>
            <EvidenceBadge source="verified" />
            <Text variant="caption" tone="textSecondary" style={{ flex: 1 }}>
              Public DNS records via Cloudflare DNS over HTTPS, just now.
            </Text>
          </Row>
          <Callout icon="info" title="What this does and doesn’t mean">
            These records only affect whether forged mail claiming to be from {result.domain} is blocked. They say nothing about whether your mailbox is secure — that depends on your password and two-step verification.
          </Callout>
        </Section>
      )}
    </Screen>
  );
}
