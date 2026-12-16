import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const demo = process.env.VITE_DEMO === '1';

export default defineConfig({
  plugins: [react(), tailwindcss(), ...(demo ? [viteSingleFile()] : [])],
  build: demo ? { target: 'es2022', outDir: 'dist-demo', assetsInlineLimit: 1e8 } : { target: 'es2022' },
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  server: { proxy: { '/api': 'http://localhost:4000', '/uploads': 'http://localhost:4000', '/ws': { target: 'ws://localhost:4000', ws: true } } },
});
