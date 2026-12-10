import Constants from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Share, View } from 'react-native';

import { Button, Callout, ListGroup, ListRow, Screen, Section, Segmented, Text, TextField, ToggleRow } from '@/components/ui';
import { cleanText } from '@/lib/validation';
import { requestNotificationPermission } from '@/services/notifications';
import { flushVault, useIsDemo, useSentinel } from '@/store';
import type { Experience, Preferences } from '@/store/types';
import { space } from '@/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const isDemo = useIsDemo();
  const profile = useSentinel((s) => s.profile);
  const prefs = useSentinel((s) => s.preferences);
  const updateProfile = useSentinel((s) => s.updateProfile);
  const setPreferences = useSentinel((s) => s.setPreferences);
  const setNotificationPrefs = useSentinel((s) => s.setNotificationPrefs);
  const enterDemo = useSentinel((s) => s.enterDemo);
  const exitDemo = useSentinel((s) => s.exitDemo);
  const wipeAll = useSentinel((s) => s.wipeAll);
  const exportJson = useSentinel((s) => s.exportJson);
  const [name, setName] = useState(profile.name ?? '');
  const native = Platform.OS !== 'web';

  const toggleAppLock = async (on: boolean) => {
    if (!on) {
      setPreferences({ appLock: false });
      return;
    }
    try {
      const level = await LocalAuthentication.getEnrolledLevelAsync();
      if (level === LocalAuthentication.SecurityLevel.NONE) {
        Alert.alert('Set a passcode first', 'App Lock uses your device passcode, Face ID or Touch ID. Set a passcode in the Settings app, then try again.');
        return;
      }
      const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Turn on App Lock', fallbackLabel: 'Use Passcode' });
      if (res.success) setPreferences({ appLock: true });
    } catch {
      Alert.alert('Unavailable', 'Device authentication is not available here.');
    }
  };

  const toggleNotifications = async (on: boolean) => {
    if (!on) {
      setNotificationPrefs({ enabled: false });
      return;
    }
    const granted = await requestNotificationPermission();
    if (granted) setNotificationPrefs({ enabled: true });
    else Alert.alert('Notifications are off', 'Allow notifications for SENTINEL in the Settings app to receive reminders.');
  };

  const doExport = () => {
    Alert.alert(
      'Export your data',
      'The export is a readable, unencrypted JSON file containing everything in your personal workspace (accounts, devices, emails, notes). Only share it somewhere you trust.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Export',
          onPress: () => {
            Share.share({ message: exportJson(), title: 'SENTINEL export' }).catch(() => undefined);
          },
        },
      ],
    );
  };

  const doWipe = () => {
    Alert.alert('Erase all data?', 'This permanently deletes your accounts, devices, history, preferences and the encryption key from this device. It cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Erase everything',
        style: 'destructive',
        onPress: async () => {
          await flushVault();
          await wipeAll();
        },
      },
    ]);
  };

  const pref = <K extends keyof Preferences>(key: K) => (value: Preferences[K]) => setPreferences({ [key]: value } as Partial<Preferences>);

  return (
    <Screen>
      {isDemo && (
        <Callout tone="demo" icon="sparkles" title="You’re viewing sample data">
          <View style={{ gap: space.sm }}>
            <Text variant="footnote" tone="textSecondary">
              The demonstration workspace is fictional and separate from your own data. Breach checks and reminders are disabled while it is active.
            </Text>
            <Button label="Leave demo and return to my data" size="small" variant="tinted" onPress={exitDemo} style={{ alignSelf: 'flex-start' }} />
          </View>
        </Callout>
      )}

      <Section title="Profile">
        <View style={{ gap: space.md }}>
          <TextField
            label="Name"
            value={name}
            onChangeText={setName}
            onBlur={() => updateProfile({ name: cleanText(name, 40).trim() || undefined })}
            placeholder="Optional"
            maxLength={40}
          />
          <Segmented<Experience>
            value={profile.experience}
            onChange={(v) => updateProfile({ experience: v })}
            options={[
              { value: 'new', label: 'New to this' },
              { value: 'comfortable', label: 'Comfortable' },
              { value: 'advanced', label: 'Advanced' },
            ]}
          />
        </View>
      </Section>

      <Section title="Appearance">
        <Segmented<Preferences['theme']>
          value={prefs.theme}
          onChange={pref('theme')}
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
        {native && (
          <ListGroup style={{ marginTop: space.md }}>
            <ToggleRow icon="hand" title="Haptic feedback" value={prefs.haptics} onChange={pref('haptics')} last />
          </ListGroup>
        )}
      </Section>

      <Section title="Security">
        <ListGroup footer="App Lock asks for Face ID, Touch ID or your passcode when SENTINEL opens or returns after a minute in the background. Privacy Shield hides the screen in the app switcher.">
          <ToggleRow icon="faceid" title="App Lock" value={prefs.appLock} onChange={toggleAppLock} disabled={!native} />
          <ToggleRow icon="eye.slash" title="Privacy Shield" value={prefs.privacyShield} onChange={pref('privacyShield')} last />
        </ListGroup>
      </Section>

      {native && (
        <Section title="Reminders">
          <ListGroup footer="Reminders are scheduled locally on this device. Nothing is sent to a server.">
            <ToggleRow icon="bell" title="Allow reminders" value={prefs.notifications.enabled} onChange={toggleNotifications} />
            <ToggleRow
              icon="calendar"
              title="Monthly review"
              subtitle="On the 1st of each month"
              value={prefs.notifications.monthlyReview}
              onChange={(v) => setNotificationPrefs({ monthlyReview: v })}
              disabled={!prefs.notifications.enabled}
            />
            <ToggleRow
              icon="refresh"
              title="Breach re-check"
              subtitle="90 days after your last email check"
              value={prefs.notifications.breachRecheck}
              onChange={(v) => setNotificationPrefs({ breachRecheck: v })}
              disabled={!prefs.notifications.enabled}
              last
            />
          </ListGroup>
        </Section>
      )}

      <Section title="Data sharing">
        <ListGroup footer="You can change these anytime. See Data Sources for exactly what each service receives.">
          <ToggleRow
            icon="envelope.shield"
            title="Breach lookups"
            subtitle="Send an email address you add to a breach database when you check it."
            value={prefs.breachLookupConsent}
            onChange={pref('breachLookupConsent')}
          />
          <ToggleRow
            icon="sparkles"
            title="Share summary with assistant"
            subtitle="Include a minimised summary (no notes, masked emails) when asking Sentinel Intelligence."
            value={prefs.assistantShareContext}
            onChange={pref('assistantShareContext')}
            last
          />
        </ListGroup>
      </Section>

      <Section title="Transparency">
        <ListGroup>
          <ListRow icon="trend" title="How scoring works" href="/settings/methodology" />
          <ListRow icon="server" title="Data sources & integrations" href="/settings/integrations" />
          <ListRow icon="history" title="Progress & history" href="/progress" last />
        </ListGroup>
      </Section>

      <Section title="Demonstration">
        <ListGroup footer="Explore SENTINEL with a fictional person’s data. Your own data is untouched and returns when you leave.">
          {isDemo ? (
            <ListRow icon="sparkles" title="Leave demonstration" onPress={exitDemo} chevron={false} last />
          ) : (
            <ListRow icon="sparkles" title="Explore with sample data" onPress={() => { enterDemo(); router.dismissTo('/'); }} last />
          )}
        </ListGroup>
      </Section>

      <Section title="Your data">
        <ListGroup footer="Data is stored only on this device, encrypted with AES-256-GCM. The key is held in the iOS Keychain and never leaves the device.">
          <ListRow icon="share" title="Export my data" subtitle="Unencrypted JSON of your personal workspace" onPress={doExport} />
          <ListRow icon="trash" title="Erase all data" onPress={doWipe} destructive chevron={false} last />
        </ListGroup>
      </Section>

      <Text variant="caption" tone="textTertiary" align="center" style={{ marginTop: space.xxl }}>
        SENTINEL {Constants.expoConfig?.version ?? ''} · Personal security, explained.
      </Text>
    </Screen>
  );
}
