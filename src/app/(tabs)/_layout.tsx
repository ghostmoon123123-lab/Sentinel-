import { NativeTabs } from 'expo-router/native-tabs';

import { useAssessment } from '@/engine/hooks';
import { useColors } from '@/theme';

export default function TabsLayout() {
  const colors = useColors();
  const { findings } = useAssessment();
  const urgent = findings.filter((f) => f.severity === 'critical' || f.severity === 'high').length;

  return (
    <NativeTabs tintColor={colors.accent} backgroundColor={colors.surface} badgeBackgroundColor={colors.danger} minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="(home)">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'shield.lefthalf.filled', selected: 'shield.lefthalf.filled' }} md="shield" />
        {urgent > 0 && <NativeTabs.Trigger.Badge>{String(urgent)}</NativeTabs.Trigger.Badge>}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="exposure">
        <NativeTabs.Trigger.Label>Exposure</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'eye', selected: 'eye.fill' }} md="visibility" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="devices">
        <NativeTabs.Trigger.Label>Devices</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'laptopcomputer.and.iphone', selected: 'laptopcomputer.and.iphone' }} md="devices" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="accounts">
        <NativeTabs.Trigger.Label>Accounts</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} md="account_circle" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="learn">
        <NativeTabs.Trigger.Label>Learn</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'graduationcap', selected: 'graduationcap.fill' }} md="school" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
