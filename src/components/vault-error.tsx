import { useState } from 'react';
import { Alert, View } from 'react-native';

import { useSentinel } from '@/store';
import { space, useColors } from '@/theme';

import { Button, Icon, Text } from './ui';

/** Shown when the encrypted store exists but cannot be decrypted (e.g. the Keychain key was lost). */
export function VaultErrorScreen() {
  const colors = useColors();
  const [busy, setBusy] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', padding: space.xxxl }}>
      <Icon name="shield.alert.fill" size={48} color={colors.warning} />
      <Text variant="title2" align="center" style={{ marginTop: space.lg }}>
        Your data could not be unlocked
      </Text>
      <Text variant="subhead" tone="textSecondary" align="center" style={{ marginTop: space.sm }}>
        SENTINEL’s encrypted store is present, but its key is no longer available in the Keychain. This can happen after
        restoring a backup to a new device, because the key never leaves the original device. The data cannot be
        recovered without that key.
      </Text>
      <Button
        label="Try again"
        variant="secondary"
        style={{ marginTop: space.xxl, minWidth: 220 }}
        onPress={() => void useSentinel.getState().hydrate()}
      />
      <Button
        label="Start fresh"
        variant="destructive"
        loading={busy}
        style={{ marginTop: space.md, minWidth: 220 }}
        onPress={() =>
          Alert.alert('Start fresh?', 'This permanently deletes the unreadable data and starts a new, empty store.', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete and start fresh',
              style: 'destructive',
              onPress: async () => {
                setBusy(true);
                await useSentinel.getState().resetCorruptedVault();
                setBusy(false);
              },
            },
          ])
        }
      />
    </View>
  );
}
