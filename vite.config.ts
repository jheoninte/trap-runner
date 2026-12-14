import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const channel = process.env.NEON_CHANNEL;
if (channel && !['line', 'toss', 'onestore', 'xiaomi', 'web', 'package'].includes(channel)) throw new Error('Unknown NEON_CHANNEL');

export default defineConfig({
  base: './',
  resolve: { alias: channel === 'package' ? [
    { find: /^.*\/mobile\/(ads|purchases|analytics|gameCenter)$/, replacement: resolve('channels/package/services.ts') },
    { find: /^.*\/clip$/, replacement: resolve('channels/package/services.ts') },
    { find: '@capacitor/browser', replacement: resolve('channels/package/services.ts') },
    { find: /^@capacitor\/(core|app|preferences)$/, replacement: resolve('channels/package/bridge.ts') },
    { find: /^.*\/haptics$/, replacement: resolve('channels/package/haptics.ts') },
  ] : [] },
  define: { 'import.meta.env.VITE_CHANNEL': JSON.stringify(channel ?? 'ios') },
  plugins: channel && ['line', 'toss', 'onestore'].includes(channel) ? [{
    name: 'distribution-entry',
    transformIndexHtml: { order: 'pre', handler: (html: string) => html.replace('/src/main.ts', `/channels/${channel}/entry.ts`) },
  }] : [],
  build: {
    ...(channel ? { outDir: `artifacts/channels/${channel}/web` } : {}),
    target: 'es2020',
    minify: 'terser',
    terserOptions: { maxWorkers: 1, compress: { drop_console: true, drop_debugger: true } },
    chunkSizeWarningLimit: 2500,
    assetsInlineLimit: 0,
  },
  server: { host: true },
});
