import { useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Callout, Card, Icon, Pill, Row, Screen, Section, Text, type IconName } from '@/components/ui';
import { getBackendStatus, type BackendStatus } from '@/services/backend';
import { space, useColors } from '@/theme';

type Provider = {
  name: string;
  icon: IconName;
  purpose: string;
  sends: string;
  access: 'direct' | 'backend' | 'device';
  key: 'none' | 'server';
  url: string;
  status?: (b: BackendStatus | null) => boolean | null;
};

const PROVIDERS: Provider[] = [
  {
    name: 'XposedOrNot',
    icon: 'envelope.shield',
    purpose: 'Free breach lookup for email addresses (used when the HIBP backend is not configured).',
    sends: 'The email address you choose to check — only when you tap Check.',
    access: 'direct',
    key: 'none',
    url: 'https://xposedornot.com',
  },
  {
    name: 'Have I Been Pwned — breached account API',
    icon: 'envelope.shield',
    purpose: 'Preferred breach lookup, via the SENTINEL backend so the API key is never in the app.',
    sends: 'The email address you check, relayed by your backend to haveibeenpwned.com.',
    access: 'backend',
    key: 'server',
    url: 'https://haveibeenpwned.com/API/v3',
    status: (b) => (b ? b.integrations.hibp : null),
  },
  {
    name: 'Have I Been Pwned — breach catalogue',
    icon: 'database',
    purpose: 'Public list of recently disclosed breaches and their descriptions.',
    sends: 'Nothing about you — a plain request for the public list.',
    access: 'direct',
    key: 'none',
    url: 'https://haveibeenpwned.com/API/v3#AllBreaches',
  },
  {
    name: 'RDAP (rdap.org)',
    icon: 'globe',
    purpose: 'Domain registration date and status for website checks.',
    sends: 'The domain name being checked.',
    access: 'direct',
    key: 'none',
    url: 'https://about.rdap.org',
  },
  {
    name: 'Cloudflare DNS over HTTPS',
    icon: 'network',
    purpose: 'DNS records for website checks and email-domain protections (SPF, DMARC, MX, DNSSEC).',
    sends: 'The domain name being checked.',
    access: 'direct',
    key: 'none',
    url: 'https://developers.cloudflare.com/1.1.1.1/encryption/dns-over-https/',
  },
  {
    name: 'Google Safe Browsing',
    icon: 'shield.alert',
    purpose: 'Known phishing and malware lists for website checks.',
    sends: 'The full web address being checked, relayed by your backend.',
    access: 'backend',
    key: 'server',
    url: 'https://developers.google.com/safe-browsing/v4',
    status: (b) => (b ? b.integrations.safeBrowsing : null),
  },
  {
    name: 'Apple software catalogue (gdmf.apple.com)',
    icon: 'iphone',
    purpose: 'Latest iOS version for this iPhone model, to verify whether it is up to date.',
    sends: 'A plain request for the public catalogue. Your device details are compared on the phone.',
    access: 'direct',
    key: 'none',
    url: 'https://support.apple.com/en-us/100100',
  },
  {
    name: 'Claude by Anthropic',
    icon: 'sparkles',
    purpose: 'Powers Sentinel Intelligence answers, via the SENTINEL backend.',
    sends: 'Your question and, only if you allow it, a minimised security summary (masked emails, no notes).',
    access: 'backend',
    key: 'server',
    url: 'https://www.anthropic.com/legal/privacy',
    status: (b) => (b ? b.integrations.assistant : null),
  },
  {
    name: 'On-device checks',
    icon: 'lock',
    purpose: 'Passcode and biometric enrolment, OS version, jailbreak heuristics, password strength, passphrase generation.',
    sends: 'Nothing. These run entirely on this device.',
    access: 'device',
    key: 'none',
    url: 'https://docs.expo.dev/versions/latest/sdk/local-authentication/',
  },
];

export default function Integrations() {
  const colors = useColors();
  const [status, setStatus] = useState<BackendStatus | null | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      getBackendStatus(true).then((s) => live && setStatus(s));
      return () => {
        live = false;
      };
    }, []),
  );

  return (
    <Screen>
      <Card style={{ marginTop: space.md, gap: space.sm }}>
        <Row gap={space.sm}>
          <Icon name="server" size={18} color={colors.accent} />
          <Text variant="headline" style={{ flex: 1 }}>
            SENTINEL backend
          </Text>
          {status === undefined ? (
            <ActivityIndicator />
          ) : status ? (
            <Pill label="Connected" fg={colors.success} bg={colors.successWash} icon="check.circle" />
          ) : (
            <Pill label="Not reachable" fg={colors.textSecondary} bg={colors.fill} icon="minus" />
          )}
        </Row>
        <Text variant="footnote" tone="textSecondary">
          Optional. The backend holds API keys for services that require them so that no secret is ever shipped inside the app. Without it, SENTINEL uses free, key-less services and its built-in offline guidance.
        </Text>
      </Card>

      <Section title="Services" caption="Every external service SENTINEL can contact, what it receives, and when.">
        <View style={{ gap: space.md }}>
          {PROVIDERS.map((p) => {
            const configured = p.status ? p.status(status ?? null) : null;
            return (
              <Card key={p.name} onPress={() => WebBrowser.openBrowserAsync(p.url)} accessibilityLabel={`${p.name}. ${p.purpose}`}>
                <Row align="flex-start" gap={space.md}>
                  <Icon name={p.icon} size={20} color={colors.accent} style={{ marginTop: 2 }} />
                  <View style={{ flex: 1, gap: space.xs }}>
                    <Text variant="headline">{p.name}</Text>
                    <Text variant="footnote" tone="textSecondary">
                      {p.purpose}
                    </Text>
                    <Text variant="footnote">
                      <Text variant="footnote" weight="600">
                        Receives:{' '}
                      </Text>
                      {p.sends}
                    </Text>
                    <Row gap={space.xs} style={{ flexWrap: 'wrap', marginTop: space.xs }}>
                      <Pill
                        label={p.access === 'device' ? 'On device' : p.access === 'backend' ? 'Via backend' : 'Direct, no key'}
                        fg={colors.textSecondary}
                        bg={colors.fill}
                      />
                      {p.key === 'server' &&
                        (configured ? (
                          <Pill label="Configured" fg={colors.success} bg={colors.successWash} icon="check.circle" />
                        ) : (
                          <Pill label={status === undefined ? 'Checking…' : 'Needs server API key'} fg={colors.warning} bg={colors.warningWash} icon="key" />
                        ))}
                    </Row>
                  </View>
                </Row>
              </Card>
            );
          })}
        </View>
      </Section>

      <Section>
        <Callout icon="info" title="What SENTINEL never does">
          It never scans networks or other people’s systems, never collects account passwords, never reads other apps, and never sends your notes anywhere. Requests are made over HTTPS only.
        </Callout>
      </Section>
    </Screen>
  );
}
