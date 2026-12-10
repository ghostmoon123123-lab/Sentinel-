import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { GlobalHeaderButtons, HeaderButton } from '@/components/header-buttons';
import {
  Button,
  Callout,
  Card,
  Icon,
  IconBadge,
  ListGroup,
  ListRow,
  Row,
  Screen,
  Section,
  Text,
  iconFor,
  scoreColor,
} from '@/components/ui';
import { controlsFor, deviceKinds, devicePlatforms } from '@/data/catalog';
import { resolveControl } from '@/engine/checks/devices';
import { useAssessment } from '@/engine/hooks';
import { relativeTime } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { useThisDeviceCheck } from '@/services/use-device-check';
import { useSentinel, useWorkspace } from '@/store';
import { space, useColors } from '@/theme';

const LOST_DEVICE_STEPS = [
  'Open Find My on another device or at icloud.com/find and mark the device as lost. This locks it and shows a contact message.',
  'Call your mobile carrier to suspend the SIM so your number cannot receive sign-in codes.',
  'Change your Apple Account password, then your email password, from a trusted device.',
  'If the device holds sensitive data and will not be recovered, erase it remotely.',
  'Remove the device from your trusted devices list in your Apple Account and other key accounts.',
];

export default function DevicesScreen() {
  const router = useRouter();
  const colors = useColors();
  const ws = useWorkspace();
  const a = useAssessment();
  const { run: runChecks, busy } = useThisDeviceCheck();
  const [showLost, setShowLost] = useState(false);
  const thisDevice = ws.devices.find((d) => d.isThisDevice);
  const probe = ws.deviceProbe;

  const deviceScore = (id: string) => {
    const cs = a.controls.filter((c) => c.id.startsWith(`dev:${id}:`));
    const p = cs.reduce((s, c) => s + c.possible, 0);
    return p ? Math.round((cs.reduce((s, c) => s + c.earned, 0) / p) * 100) : null;
  };

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Devices',
          headerRight: () => (
            <Row gap={space.md}>
              <HeaderButton icon="plus" label="Add device" onPress={() => router.push('/device-form')} />
              <GlobalHeaderButtons />
            </Row>
          ),
        }}
      />

      {/* This iPhone */}
      {!thisDevice ? (
        <Card>
          <Row gap={space.md} align="flex-start">
            <IconBadge name="iphone" color={colors.accent} background={colors.accentWash} size={44} />
            <View style={{ flex: 1 }}>
              <Text variant="headline">Check this {Platform.OS === 'ios' ? 'iPhone' : 'device'}</Text>
              <Text variant="footnote" tone="textSecondary" style={{ marginTop: 2 }}>
                SENTINEL can confirm a passcode is set and compare your iOS version with the latest Apple publishes for your model. Everything else is a guided checklist.
              </Text>
            </View>
          </Row>
          <Button label="Run automatic checks" icon="shield.check" onPress={runChecks} loading={busy} style={{ marginTop: space.lg }} />
        </Card>
      ) : (
        <Card onPress={() => router.push({ pathname: '/devices/[id]', params: { id: thisDevice.id } })} accessibilityLabel={`${thisDevice.name} automatic checks`}>
          <Row gap={space.md}>
            <IconBadge name="iphone" color={colors.accent} background={colors.accentWash} size={44} />
            <View style={{ flex: 1 }}>
              <Text variant="headline">{thisDevice.name}</Text>
              <Text variant="footnote" tone="textSecondary">
                This device · checked {relativeTime(probe?.checkedAt).toLowerCase()}
              </Text>
            </View>
            <Text variant="title3" tabular style={{ color: scoreColor(colors, deviceScore(thisDevice.id)) }}>
              {deviceScore(thisDevice.id) ?? '—'}
            </Text>
          </Row>
          <View style={{ marginTop: space.md, gap: space.sm }}>
            {(['screen-lock', 'os-updated'] as const).map((c) => {
              const r = resolveControl(thisDevice, c, probe);
              const ok = r.value === 'yes';
              const unknown = r.value === 'unknown';
              return (
                <Row key={c} gap={space.sm} align="flex-start">
                  <Icon name={unknown ? 'question' : ok ? 'check.circle' : 'warning'} size={16} color={unknown ? colors.textTertiary : ok ? colors.success : colors.danger} style={{ marginTop: 1 }} />
                  <Text variant="footnote" tone="textSecondary" style={{ flex: 1 }}>
                    {unknown ? (c === 'os-updated' ? 'Latest iOS version could not be verified — confirm manually.' : 'Passcode status unavailable.') : r.detail}
                  </Text>
                </Row>
              );
            })}
          </View>
          <Button label="Run checks again" icon="refresh" variant="secondary" size="small" onPress={runChecks} loading={busy} style={{ marginTop: space.md, alignSelf: 'flex-start' }} />
        </Card>
      )}

      {/* Inventory */}
      <Section title="Inventory" action={{ label: 'Add', onPress: () => router.push('/device-form') }}>
        {ws.devices.length ? (
          <ListGroup>
            {ws.devices.map((d, i) => {
              const applicable = controlsFor(d.kind, d.platform);
              const answered = applicable.filter((c) => resolveControl(d, c, d.isThisDevice ? probe : undefined).value !== 'unknown').length;
              const issues = a.findings.filter((f) => f.entity?.id === d.id).length;
              const score = deviceScore(d.id);
              return (
                <ListRow
                  key={d.id}
                  icon={iconFor(deviceKinds[d.kind].icon)}
                  iconColor={issues ? colors.warning : colors.textSecondary}
                  title={d.name}
                  subtitle={[
                    `${devicePlatforms[d.platform]}${d.osVersion ? ` ${d.osVersion}` : ''}`,
                    issues ? `${issues} issue${issues === 1 ? '' : 's'}` : answered < applicable.length ? `${applicable.length - answered} to check` : 'All checks met',
                  ].join(' · ')}
                  value={score === null ? undefined : String(score)}
                  href={{ pathname: '/devices/[id]', params: { id: d.id } }}
                  last={i === ws.devices.length - 1}
                />
              );
            })}
          </ListGroup>
        ) : (
          <Text variant="footnote" tone="textSecondary">
            Add laptops, tablets and your Wi-Fi router to assess them with guided checklists.
          </Text>
        )}
      </Section>

      {/* Lost device */}
      <Section title="If a device is lost or stolen">
        <Card onPress={() => setShowLost((v) => !v)} accessibilityLabel="Lost device plan">
          <Row gap={space.md}>
            <IconBadge name="target" color={colors.warning} background={colors.warningWash} />
            <View style={{ flex: 1 }}>
              <Text variant="subhead" weight="600">
                Your lost-device plan
              </Text>
              <Text variant="footnote" tone="textSecondary">
                Five steps, in order. Read them now, not on the day.
              </Text>
            </View>
            <Icon name="chevron.right" size={13} color={colors.textTertiary} style={{ transform: [{ rotate: showLost ? '90deg' : '0deg' }] }} />
          </Row>
          {showLost && (
            <View style={{ marginTop: space.md, gap: space.sm }}>
              {LOST_DEVICE_STEPS.map((s, i) => (
                <Row key={i} gap={space.sm} align="flex-start">
                  <Text variant="footnote" weight="700" tone="accent" style={{ width: 16 }}>
                    {i + 1}
                  </Text>
                  <Text variant="footnote" style={{ flex: 1 }}>
                    {s}
                  </Text>
                </Row>
              ))}
            </View>
          )}
        </Card>
      </Section>

      <View style={{ marginTop: space.xxl }}>
        <Callout icon="info" title="What SENTINEL can and cannot see">
          iOS keeps apps isolated from each other. SENTINEL can check whether a passcode is set and which iOS version is installed. It cannot scan for malware, inspect other apps, or read settings such as Find My or iCloud Backup — those are confirmed by you and labelled “You reported”.
        </Callout>
      </View>
    </Screen>
  );
}
