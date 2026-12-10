import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { haptic } from '@/lib/haptics';
import { space, useColors } from '@/theme';

import { Icon, type IconName } from './ui';

export function HeaderButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={() => {
        haptic.selection();
        onPress();
      }}
      style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, padding: 4 })}
    >
      <Icon name={icon} size={20} color={colors.accent} weight="medium" />
    </Pressable>
  );
}

/** Assistant + settings, shown on every tab root. */
export function GlobalHeaderButtons() {
  const router = useRouter();
  return (
    <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
      <HeaderButton icon="sparkles" label="Ask Sentinel Intelligence" onPress={() => router.push('/assistant')} />
      <HeaderButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
    </View>
  );
}
