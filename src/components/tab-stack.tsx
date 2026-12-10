import { Stack } from 'expo-router';
import type { ComponentProps } from 'react';

import { useColors } from '@/theme';

/** Shared native stack configuration for every tab: large collapsing titles, quiet chrome. */
export function TabStack({ children }: { children?: ComponentProps<typeof Stack>['children'] }) {
  const colors = useColors();
  return (
    <Stack
      screenOptions={{
        headerLargeTitleEnabled: true,
        headerLargeTitleShadowVisible: false,
        headerShadowVisible: false,
        headerTintColor: colors.accent,
        headerTitleStyle: { color: colors.text },
        headerLargeTitleStyle: { color: colors.text },
        headerStyle: { backgroundColor: colors.background },
        headerLargeStyle: { backgroundColor: colors.background },
        contentStyle: { backgroundColor: colors.background },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      {children}
    </Stack>
  );
}
