// No bridge SDK is bundled. Android owns its lifecycle and uses origin-local storage.
export const Capacitor = { isNativePlatform: () => false, getPlatform: () => 'web' };
export const App = { addListener: async (..._args: unknown[]) => ({ remove: async () => {} }) };
export const Preferences = {
  get: async ({ key }: { key: string }) => ({ value: localStorage.getItem(key) }),
  set: async ({ key, value }: { key: string; value: string }) => { localStorage.setItem(key, value); },
};
