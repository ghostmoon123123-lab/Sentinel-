import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Chip, Section, Text, TextField, iconFor } from '@/components/ui';
import { deviceKinds, devicePlatforms } from '@/data/catalog';
import { haptic } from '@/lib/haptics';
import { useSentinel, useWorkspace } from '@/store';
import type { DeviceKind, DevicePlatform } from '@/store/types';
import { space, useColors } from '@/theme';

const PLATFORMS_FOR: Record<DeviceKind, DevicePlatform[]> = {
  phone: ['ios', 'android', 'other'],
  tablet: ['ipados', 'android', 'other'],
  laptop: ['macos', 'windows', 'chromeos', 'linux', 'other'],
  desktop: ['macos', 'windows', 'linux', 'other'],
  watch: ['watchos', 'android', 'other'],
  tv: ['other'],
  router: ['other'],
  other: ['other'],
};

export default function DeviceForm() {
  const params = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const colors = useColors();
  const ws = useWorkspace();
  const upsert = useSentinel((s) => s.upsertDevice);
  const existing = ws.devices.find((d) => d.id === params.id);

  const [name, setName] = useState(existing?.name ?? '');
  const [kind, setKind] = useState<DeviceKind>(existing?.kind ?? 'laptop');
  const [platform, setPlatform] = useState<DevicePlatform>(existing?.platform ?? 'macos');
  const [osVersion, setOsVersion] = useState(existing?.osVersion ?? '');
  const [model, setModel] = useState(existing?.model ?? '');
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    if (!name.trim()) {
      setError('Give the device a name.');
      return;
    }
    const id = upsert({
      id: existing?.id,
      name: name.trim(),
      kind,
      platform,
      osVersion: osVersion.trim() || undefined,
      model: model.trim() || undefined,
      isThisDevice: existing?.isThisDevice,
      notes: existing?.notes,
    });
    haptic.success();
    if (existing) router.back();
    else router.replace({ pathname: '/devices/[id]', params: { id } });
  };

  const headerBtn = (label: string, onPress: () => void, bold?: boolean) => (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button">
      <Text variant="body" tone="accent" weight={bold ? '600' : '400'}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: space.lg, paddingBottom: 80 }} keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen
        options={{
          title: existing ? 'Edit Device' : 'Add Device',
          headerLeft: () => headerBtn('Cancel', () => router.back()),
          headerRight: () => headerBtn('Save', save, true),
        }}
      />
      <TextField
        label="Name"
        placeholder="e.g. Work laptop"
        value={name}
        onChangeText={(t) => {
          setName(t);
          setError(null);
        }}
        error={error ?? undefined}
        maxLength={80}
      />

      <Section title="Type">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {(Object.keys(deviceKinds) as DeviceKind[]).map((k) => (
            <Chip
              key={k}
              label={deviceKinds[k].label}
              icon={iconFor(deviceKinds[k].icon)}
              active={kind === k}
              onPress={() => {
                setKind(k);
                if (!PLATFORMS_FOR[k].includes(platform)) setPlatform(PLATFORMS_FOR[k][0]);
              }}
            />
          ))}
        </View>
      </Section>

      {PLATFORMS_FOR[kind].length > 1 && (
        <Section title="Operating system">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {PLATFORMS_FOR[kind].map((p) => (
              <Chip key={p} label={devicePlatforms[p]} active={platform === p} onPress={() => setPlatform(p)} />
            ))}
          </View>
        </Section>
      )}

      <Section title="Details (optional)">
        <View style={{ gap: space.md }}>
          <TextField label={kind === 'router' ? 'Firmware version' : 'Version'} placeholder="e.g. 15.4" value={osVersion} onChangeText={setOsVersion} autoCapitalize="none" maxLength={40} />
          <TextField label="Model" placeholder="e.g. MacBook Air (M2)" value={model} onChangeText={setModel} maxLength={80} />
        </View>
      </Section>
    </ScrollView>
  );
}
