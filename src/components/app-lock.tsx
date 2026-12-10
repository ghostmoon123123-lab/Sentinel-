/**
 * App lock and privacy shield.
 *
 *  - Privacy shield: when the app goes inactive (app switcher, notification
 *    centre) its contents are covered so account inventories are not captured
 *    in the system snapshot.
 *  - App lock: optional Face ID / Touch ID / passcode gate on launch and after
 *    the app has been in the background for more than 60 seconds.
 */
import * as LocalAuthentication from 'expo-local-authentication';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';

import { flushVault, useSentinel } from '@/store';
import { space, useColors } from '@/theme';

import { Button, Icon, Text } from './ui';

const RELOCK_AFTER_MS = 60_000;

export function AppLockGate({ children }: { children: ReactNode }) {
  const colors = useColors();
  const locked = useSentinel((s) => s.locked);
  const appLock = useSentinel((s) => s.preferences.appLock);
  const shield = useSentinel((s) => s.preferences.privacyShield);
  const [covered, setCovered] = useState(false);
  const backgroundedAt = useRef<number | null>(null);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setCovered(false);
        const since = backgroundedAt.current;
        backgroundedAt.current = null;
        if (appLock && since && Date.now() - since > RELOCK_AFTER_MS) useSentinel.getState().setLocked(true);
      } else {
        if (shield) setCovered(true);
        if (state === 'background') {
          backgroundedAt.current = Date.now();
          void flushVault();
        }
      }
    });
    return () => sub.remove();
  }, [appLock, shield]);

  return (
    <View style={{ flex: 1 }}>
      {children}
      {locked && <LockScreen />}
      {!locked && covered && (
        <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: colors.background }]} accessibilityElementsHidden>
          <Icon name="shield.check.fill" size={56} color={colors.brand} />
        </View>
      )}
    </View>
  );
}

function LockScreen() {
  const colors = useColors();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);

  const unlock = () => {
    setBusy(true);
    setError(null);
    void authenticate();
  };

  // Only updates state after the system prompt resolves.
  const authenticate = async () => {
    if (Platform.OS === 'web') {
      useSentinel.getState().setLocked(false);
      return;
    }
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock SENTINEL',
        fallbackLabel: 'Use Passcode',
      });
      if (result.success) useSentinel.getState().setLocked(false);
      else if (result.error !== 'user_cancel' && result.error !== 'app_cancel') setError('Authentication failed. Try again.');
    } catch {
      setError('Authentication is unavailable on this device.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void authenticate();
  }, []);

  return (
    <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: colors.background, padding: space.xxxl }]}>
      <Icon name="lock.fill" size={44} color={colors.brand} />
      <Text variant="title2" align="center" style={{ marginTop: space.lg }}>
        SENTINEL is locked
      </Text>
      <Text variant="subhead" tone="textSecondary" align="center" style={{ marginTop: space.xs }}>
        Unlock with Face ID, Touch ID or your passcode.
      </Text>
      {error && (
        <Text variant="footnote" tone="danger" align="center" style={{ marginTop: space.md }}>
          {error}
        </Text>
      )}
      <Button label="Unlock" icon="faceid" onPress={unlock} loading={busy} style={{ marginTop: space.xxl, minWidth: 200 }} />
    </View>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center', justifyContent: 'center' } });
