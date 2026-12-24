import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export function triggerHaptic(style: 'light' | 'medium' | 'heavy' = 'light'): void {
  if (Platform.OS === 'web') return;
  try {
    const impact =
      style === 'heavy'
        ? Haptics.ImpactFeedbackStyle.Heavy
        : style === 'medium'
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light;
    void Haptics.impactAsync(impact);
  } catch {
    // Ignore on unsupported devices
  }
}
