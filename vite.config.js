import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    // Arena previews are reached through a generated HTTPS host.
    allowedHosts: true,
  },
  build: {
    outDir: 'dist',
  },
});
