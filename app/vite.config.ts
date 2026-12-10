import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const usePolling =
  (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env?.CHOKIDAR_USEPOLLING === 'true';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5174,
    watch: {
      usePolling,
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/leaflet')) return 'vendor-leaflet';
          if (id.includes('node_modules/@supabase')) return 'vendor-supabase';
          if (id.includes('node_modules/react')) return 'vendor-react';
        },
      },
    },
  },
});
