import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const OBS_URL = process.env.OBS_URL ?? 'ws://127.0.0.1:4455';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/obs': { target: OBS_URL, ws: true, rewrite: () => '/' },
    },
  },
});
