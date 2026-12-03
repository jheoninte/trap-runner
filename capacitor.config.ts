import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.interest.neontrickster',
  appName: 'Neon Trickster',
  webDir: 'dist',
  ios: { backgroundColor: '#0b0e2e', contentInset: 'never', preferredContentMode: 'mobile' },
};
export default config;
