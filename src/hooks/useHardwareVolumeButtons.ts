import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';

interface VolumeManagerLike {
  getVolume: () => Promise<{ volume: number }>;
  setVolume: (
    value: number,
    config?: { showUI?: boolean; playSound?: boolean; type?: string }
  ) => Promise<void>;
  showNativeVolumeUI: (config: { enabled: boolean }) => Promise<void>;
  addVolumeListener: (
    cb: (result: { volume: number; type?: string }) => void
  ) => { remove: () => void };
}

function loadVolumeManager(): VolumeManagerLike | null {
  if (Platform.OS === 'web') return null;
  try {
    // Dynamic require so Expo Go (which lacks this native module) does not crash on boot.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-volume-manager');
    const vm = (mod?.VolumeManager ?? mod?.default) as VolumeManagerLike | undefined;
    if (!vm || typeof vm.addVolumeListener !== 'function') return null;
    return vm;
  } catch {
    return null;
  }
}

const SAFE_MIN = 0.15;
const SAFE_MAX = 0.85;
const RESET_TARGET = 0.5;
const DELTA_THRESHOLD = 0.005;

/**
 * Intercepts hardware Volume Up / Volume Down buttons while the app is in the foreground
 * (in standalone APK / development builds) and routes them to the LG TV volume controls.
 * Safely no-ops on Web and inside Expo Go.
 */
export function useHardwareVolumeButtons(
  onVolumeUp: () => void,
  onVolumeDown: () => void,
  enabled = true
): void {
  const onUpRef = useRef(onVolumeUp);
  const onDownRef = useRef(onVolumeDown);
  onUpRef.current = onVolumeUp;
  onDownRef.current = onVolumeDown;

  useEffect(() => {
    if (!enabled) return;

    const vm = loadVolumeManager();
    if (!vm) return;

    let active = true;
    let baseline = RESET_TARGET;
    let ignoreUntil = 0;
    let subscription: { remove: () => void } | null = null;

    const anchorBaseline = async (target: number) => {
      try {
        ignoreUntil = Date.now() + 250;
        baseline = target;
        await vm.setVolume(target, { showUI: false, playSound: false, type: 'music' });
      } catch {
        // Ignore if device blocks programmatic volume reset
      }
    };

    const startIntercept = async () => {
      try {
        await vm.showNativeVolumeUI({ enabled: false });
        const current = await vm.getVolume();
        if (!active) return;

        const vol = typeof current?.volume === 'number' ? current.volume : RESET_TARGET;
        if (vol <= SAFE_MIN || vol >= SAFE_MAX) {
          await anchorBaseline(RESET_TARGET);
        } else {
          baseline = vol;
        }
      } catch {
        // Native module unavailable (e.g. Expo Go) — silently skip
        return;
      }

      if (!active) return;

      try {
        subscription?.remove();
        subscription = vm.addVolumeListener((result) => {
          if (!active) return;
          if (Date.now() < ignoreUntil) return;
          if (result.type && result.type !== 'music') return;

          const nextVol = result.volume;
          const diff = nextVol - baseline;
          if (Math.abs(diff) < DELTA_THRESHOLD) return;

          if (diff > 0) {
            onUpRef.current();
          } else {
            onDownRef.current();
          }

          // Keep the phone's system volume near the middle so repeated presses
          // never get stuck at 0% or 100%.
          const target =
            nextVol <= SAFE_MIN || nextVol >= SAFE_MAX ? RESET_TARGET : baseline;
          void anchorBaseline(target);
        });
      } catch {
        // Ignore in Expo Go
      }
    };

    const stopIntercept = () => {
      subscription?.remove();
      subscription = null;
      try {
        void vm.showNativeVolumeUI({ enabled: true });
      } catch {
        // Ignore
      }
    };

    void startIntercept();

    const appStateSub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        void startIntercept();
      } else {
        stopIntercept();
      }
    });

    return () => {
      active = false;
      appStateSub.remove();
      stopIntercept();
    };
  }, [enabled]);
}
