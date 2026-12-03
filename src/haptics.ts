import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { save, persist } from './save';

let lastAt = -Infinity;
let lastPriority = -1;
function pulse(pattern: number | number[], style: ImpactStyle, priority: number, success = false): void {
  if (save.hapticsEnabled === false || document.hidden) return;
  const now = performance.now();
  // Prevent trap clusters from flooding the motor; death/clear override smaller cues.
  if (now - lastAt < 90 && priority <= lastPriority) return;
  lastAt = now; lastPriority = priority;
  try {
    if (Capacitor.isNativePlatform()) {
      void (success ? Haptics.notification({ type: NotificationType.Success }) : Haptics.impact({ style })).catch(() => {});
    } else if (typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch { /* Unsupported or blocked devices keep the same game rules. */ }
}

export const haptics = {
  get enabled(): boolean { return save.hapticsEnabled !== false; },
  setEnabled(enabled: boolean): void {
    save.hapticsEnabled = enabled;
    persist();
    if (!enabled) { try { navigator.vibrate?.(0); } catch { /* unsupported */ } }
    else { lastAt = -Infinity; this.tap(); }
  },
  tap(): void { pulse(10, ImpactStyle.Light, 0); },
  land(strength: number): void {
    if (strength > 0.3) pulse(strength > 0.7 ? 28 : 15, strength > 0.7 ? ImpactStyle.Medium : ImpactStyle.Light, 1);
  },
  warn(): void { pulse(15, ImpactStyle.Light, 1); },
  bump(): void { pulse([22, 25, 18], ImpactStyle.Medium, 2); },
  death(): void { pulse(65, ImpactStyle.Heavy, 4); },
  thud(): void { pulse(26, ImpactStyle.Medium, 2); },
  win(): void { pulse([25, 45, 50], ImpactStyle.Medium, 5, true); },
};
