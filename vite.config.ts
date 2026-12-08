import { defineConfig } from 'vite';

const channel = process.env.NEON_CHANNEL;
if (channel && !['line', 'toss', 'onestore', 'xiaomi'].includes(channel)) throw new Error('Unknown NEON_CHANNEL');

export default defineConfig({
  base: './',
  define: { 'import.meta.env.VITE_CHANNEL': JSON.stringify(channel ?? 'ios') },
  plugins: channel && channel !== 'xiaomi' ? [{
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
