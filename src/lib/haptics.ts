import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { useSentinel } from '@/store';

function enabled() {
  return Platform.OS !== 'web' && useSentinel.getState().preferences.haptics;
}

export const haptic = {
  selection() {
    if (enabled()) Haptics.selectionAsync().catch(() => {});
  },
  light() {
    if (enabled()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  success() {
    if (enabled()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  warning() {
    if (enabled()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  },
};
