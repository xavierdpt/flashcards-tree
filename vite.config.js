import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: 'client',
  plugins: [react()],
  cacheDir: '/tmp/vite', // in the container: no node_modules folder in the project
  build: { outDir: '../dist', emptyOutDir: true },
  server: { port: 5173, strictPort: true, proxy: { '/api': 'http://127.0.0.1:3001', '/svg': 'http://127.0.0.1:3001', '/scenes': 'http://127.0.0.1:3001', '/three': 'http://127.0.0.1:3001' } },
});
