import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { HeaderButton } from '@/components/header-buttons';
import {
  AnswerButtons,
  Button,
  Card,
  EmptyState,
  EvidenceBadge,
  Icon,
  IconBadge,
  ListGroup,
  ListRow,
  Row,
  Screen,
  Section,
  Text,
  iconFor,
} from '@/components/ui';
import { controlsFor, deviceControls, deviceKinds, devicePlatforms } from '@/data/catalog';
import { resolveControl } from '@/engine/checks/devices';
import { useAssessment } from '@/engine/hooks';
import { relativeTime } from '@/lib/dates';
import { useSentinel, useWorkspace } from '@/store';
import type { DeviceControlId } from '@/store/types';
import { space, useColors } from '@/theme';

const ANSWERS = [
  { value: 'yes' as const, label: 'Yes', tone: 'success' as const },
  { value: 'no' as const, label: 'No', tone: 'danger' as const },
  { value: 'unknown' as const, label: 'Not sure', tone: 'neutral' as const },
];

export default function DeviceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const ws = useWorkspace();
  const a = useAssessment();
  const setControl = useSentinel((s) => s.setDeviceControl);
  const remove = useSentinel((s) => s.deleteDevice);
  const [open, setOpen] = useState<DeviceControlId | null>(null);
  const device = ws.devices.find((d) => d.id === id);

  if (!device) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Device' }} />
        <EmptyState icon="iphone" title="Device not found" message="It may have been removed." action={{ label: 'Back', onPress: () => router.back() }} />
      </Screen>
    );
  }

  const probe = device.isThisDevice ? ws.deviceProbe : undefined;
  const applicable = controlsFor(device.kind, device.platform);
  const controls = a.controls.filter((c) => c.id.startsWith(`dev:${device.id}:`));
  const possible = controls.reduce((s, c) => s + c.possible, 0);
  const score = possible ? Math.round((controls.reduce((s, c) => s + c.earned, 0) / possible) * 100) : null;
  const history = applicable
    .map((c) => ({ c, at: device.controls[c]?.answeredAt, v: device.controls[c]?.value }))
    .filter((h) => h.at)
    .sort((x, y) => (y.at ?? '').localeCompare(x.at ?? ''));

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: device.name,
          headerLargeTitleEnabled: false,
          headerRight: () => <HeaderButton icon="edit" label="Edit device" onPress={() => router.push({ pathname: '/device-form', params: { id: device.id } })} />,
        }}
      />
      <Card>
        <Row gap={space.md}>
          <IconBadge name={iconFor(deviceKinds[device.kind].icon)} color={colors.accent} background={colors.accentWash} size={48} />
          <View style={{ flex: 1 }}>
            <Text variant="title3">{device.name}</Text>
            <Text variant="footnote" tone="textSecondary">
              {[device.model, `${devicePlatforms[device.platform]}${device.osVersion ? ` ${device.osVersion}` : ''}`].filter(Boolean).join(' · ')}
            </Text>
            {device.isThisDevice && (
              <Text variant="caption" tone="accent" weight="600">
                This device
              </Text>
            )}
          </View>
          {score !== null && (
            <View style={{ alignItems: 'flex-end' }}>
              <Text variant="title2" tabular>
                {score}
              </Text>
              <Text variant="caption" tone="textTertiary">
                device score
              </Text>
            </View>
          )}
        </Row>
      </Card>

      {probe && (
        <Section title="Automatic checks" caption={`Last run ${relativeTime(probe.checkedAt).toLowerCase()}.`}>
          <ListGroup>
            <ListRow
              title="Device passcode"
              value={probe.enrolledLevel === undefined ? 'Unavailable' : probe.enrolledLevel > 0 ? 'Set' : 'Not set'}
              subtitle="Verified with iOS LocalAuthentication"
            />
            <ListRow
              title="Biometrics"
              value={probe.biometricKind === 'face' ? 'Face ID' : probe.biometricKind === 'fingerprint' ? 'Touch ID' : probe.biometricKind === 'iris' ? 'Optic ID' : 'Not enrolled'}
            />
            <ListRow title="Installed version" value={probe.osVersion ? `${probe.osName ?? 'iOS'} ${probe.osVersion}` : 'Unknown'} />
            <ListRow
              title="Latest for this model"
              value={probe.latestOsVersion ?? 'Unavailable'}
              subtitle={probe.latestOsSource === 'apple-gdmf' ? 'Apple’s public software-update catalogue' : 'Could not reach Apple’s catalogue — confirm in Settings'}
            />
            <ListRow title="Model identifier" value={probe.modelId ?? 'Unknown'} last />
          </ListGroup>
        </Section>
      )}

      <Section title="Security checklist" caption="Tap an item for why it matters and how to check it.">
        <View style={{ gap: space.sm }}>
          {applicable.map((c) => {
            const info = deviceControls[c];
            const r = resolveControl(device, c, probe);
            const locked = r.evidence === 'verified' || (r.evidence === 'estimated' && device.isThisDevice);
            const expanded = open === c;
            const statusColor = r.value === 'yes' ? colors.success : r.value === 'no' ? colors.danger : colors.textTertiary;
            const steps = info.how[device.platform] ?? info.how.default ?? [];
            return (
              <Card key={c}>
                <Pressable onPress={() => setOpen(expanded ? null : c)} accessibilityRole="button" accessibilityLabel={`${info.label}. ${r.value === 'unknown' ? 'Not answered' : r.value}`}>
                  <Row gap={space.md}>
                    <Icon name={r.value === 'yes' ? 'check.circle' : r.value === 'no' ? 'close.circle' : 'circle'} size={22} color={statusColor} />
                    <View style={{ flex: 1 }}>
                      <Text variant="subhead" weight="600">
                        {info.label}
                      </Text>
                      <Text variant="footnote" tone="textSecondary">
                        {info.question}
                      </Text>
                    </View>
                    <Icon name="chevron.right" size={12} color={colors.textTertiary} style={{ transform: [{ rotate: expanded ? '90deg' : '0deg' }] }} />
                  </Row>
                </Pressable>
                {expanded && (
                  <View style={{ marginTop: space.md, gap: space.sm }}>
                    <Text variant="footnote">{info.why}</Text>
                    {steps.map((s, i) => (
                      <Text key={i} variant="footnote" tone="textSecondary">
                        {i + 1}. {s}
                      </Text>
                    ))}
                  </View>
                )}
                <View style={{ marginTop: space.md }}>
                  {locked ? (
                    <Row gap={space.sm} style={{ flexWrap: 'wrap' }}>
                      <EvidenceBadge source={r.evidence} />
                      <Text variant="caption" tone="textSecondary" style={{ flex: 1 }}>
                        {r.detail}
                      </Text>
                    </Row>
                  ) : (
                    <AnswerButtons options={ANSWERS} value={device.controls[c]?.value} onChange={(v) => setControl(device.id, c, v ?? 'unknown')} />
                  )}
                </View>
              </Card>
            );
          })}
        </View>
      </Section>

      <Section title="Device history">
        {history.length || probe ? (
          <ListGroup>
            {probe && <ListRow title="Automatic checks ran" subtitle={relativeTime(probe.checkedAt)} last={!history.length} />}
            {history.slice(0, 10).map((h, i, arr) => (
              <ListRow
                key={h.c}
                title={`${deviceControls[h.c].label}: ${h.v === 'yes' ? 'Yes' : h.v === 'no' ? 'No' : 'Not sure'}`}
                subtitle={relativeTime(h.at)}
                last={i === arr.length - 1}
              />
            ))}
          </ListGroup>
        ) : (
          <Text variant="footnote" tone="textSecondary">
            Answers you record will appear here with dates.
          </Text>
        )}
      </Section>

      <Button
        label="Remove device"
        variant="destructive"
        size="medium"
        style={{ marginTop: space.xxl }}
        onPress={() =>
          Alert.alert(`Remove ${device.name}?`, 'Its checklist answers will be deleted from SENTINEL.', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Remove',
              style: 'destructive',
              onPress: () => {
                remove(device.id);
                router.back();
              },
            },
          ])
        }
      />
    </Screen>
  );
}
