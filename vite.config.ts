import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import path from 'node:path';

// `npm run build:single`: one self-contained index.html for the Claude-hosted demo (downloads/print swapped for clipboard).
// `npm run build:standalone`: one self-contained index.html for any web host (downloads and print enabled).
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'single' || mode === 'standalone' ? [viteSingleFile()] : [])],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  build: { outDir: mode === 'single' ? 'dist-single' : mode === 'standalone' ? 'dist-standalone' : 'dist' },
}));
