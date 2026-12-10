import { Alert } from 'react-native';

import { haptic } from '@/lib/haptics';
import { useIsDemo, useSentinel } from '@/store';

import { checkEmailBreaches } from './breach';
import { HttpError } from './http';

/** Runs a breach check and stores the result (or a readable error). Disabled in the demo. */
export function useBreachCheck() {
  const setResult = useSentinel((s) => s.setEmailResult);
  const isDemo = useIsDemo();
  return async (id: string, email: string) => {
    if (isDemo) {
      Alert.alert('Demonstration mode', 'Breach checks are disabled in the demo so sample addresses are never sent to a real provider.');
      return;
    }
    try {
      const res = await checkEmailBreaches(email);
      setResult(id, res);
      haptic.success();
    } catch (error) {
      const message = error instanceof HttpError ? error.message : 'The check could not be completed.';
      setResult(id, { error: message });
      haptic.warning();
    }
  };
}

