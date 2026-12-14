export type Channel = 'ios' | 'line' | 'toss' | 'onestore' | 'xiaomi' | 'web' | 'package';

export function distributionProfile(value = 'ios') {
  if (!['ios', 'line', 'toss', 'onestore', 'xiaomi', 'web', 'package'].includes(value)) throw new Error(`Unknown distribution: ${value}`);
  const channel = value as Channel;
  return Object.freeze({ channel, packageVersion: channel === 'package', defaultLanguage: channel === 'line' ? 'ja' : channel === 'toss' ? 'ko' : undefined,
    storeKit: channel === 'ios', gameCenter: channel === 'ios',
    saveKey: channel === 'ios' ? 'neon-trickster.v1' : `neon-trickster.${channel}.v1` });
}

export const distribution = distributionProfile(import.meta.env?.VITE_CHANNEL);
