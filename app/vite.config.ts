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
});
