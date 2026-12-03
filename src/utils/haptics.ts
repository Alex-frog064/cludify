import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export function triggerSelectionHaptic() {
  if (Platform.OS === 'web') return;
  void Haptics.selectionAsync().catch((error: unknown) => {
    if (__DEV__) console.warn('Selection haptic feedback is unavailable.', error);
  });
}
