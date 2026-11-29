import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  base: mode === 'e2e' ? '/' : mode === 'apk' ? './' : '/dream-painter/',
  plugins: [react()],
  define: {
    __DATA_MODE__: JSON.stringify(mode === 'e2e' ? 'stub' : 'supabase'),
  },
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
}));
