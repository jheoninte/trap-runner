// Phone vibration. Uses the Vibration API: works on Android (Chrome / Firefox), is silently ignored where
// unsupported (iOS Safari has no web vibration) and on desktop. Always wrapped so it can never throw.
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

function vib(pattern: number | number[]): void {
  if (Capacitor.isNativePlatform()) {
    const promise = Array.isArray(pattern)
      ? Haptics.notification({ type: NotificationType.Success })
      : Haptics.impact({ style: pattern >= 80 ? ImpactStyle.Heavy : pattern >= 30 ? ImpactStyle.Medium : ImpactStyle.Light });
    void promise.catch(() => {});
    return;
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch { /* some embeds block it */ }
}

export const haptics = {
  /** a jump / button press */
  tap(): void { vib(12); },
  /** pop-up spikes, trapdoors, flying-spike warning */
  warn(): void { vib(20); },
  /** the door bolts, the floor is tripped */
  bump(): void { vib([30, 20, 40]); },
  /** death */
  death(): void { vib(90); },
  /** a tombstone drops */
  thud(): void { vib(35); },
  /** level clear */
  win(): void { vib([40, 40, 40, 40, 120]); },
};
