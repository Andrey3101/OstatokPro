import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // общий пакет подключается исходниками (ESM), без отдельной сборки в dev
      '@ostatokpro/shared': path.resolve(__dirname, '../shared/src/index.ts'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:3000', changeOrigin: true },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (/react-router|@remix-run/.test(id)) return 'router';
            if (/react-dom|\/react\//.test(id)) return 'react';
            return 'vendor';
          }
          return undefined;
        },
      },
    },
  },
});
