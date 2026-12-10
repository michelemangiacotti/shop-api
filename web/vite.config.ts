import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// L'API (npm run dev) gira su :3000: in sviluppo Vite le inoltra le sue rotte.
const API = `http://localhost:${process.env.API_PORT ?? 3000}`;
const API_PATHS = ['/auth', '/products', '/cart', '/orders', '/health'];

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  server: {
    port: 5173,
    proxy: Object.fromEntries(API_PATHS.map((path) => [path, API])),
  },
  preview: {
    proxy: Object.fromEntries(API_PATHS.map((path) => [path, API])),
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
