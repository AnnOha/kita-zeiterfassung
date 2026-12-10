import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiPort = process.env.API_PORT ?? 3000;

export default defineConfig({
  root: 'web',
  plugins: [react()],
  // Inlined data: URIs would be blocked by the server's CSP (default-src 'self').
  build: { outDir: '../dist', emptyOutDir: true, assetsInlineLimit: 0 },
  server: {
    port: 5173,
    // changeOrigin stays off so Host still matches Origin and the server's CSRF check passes.
    proxy: { '/api': { target: `http://127.0.0.1:${apiPort}`, changeOrigin: false } },
  },
});
