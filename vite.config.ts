import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  },
  optimizeDeps: {
    include: [
      '@pixi/canvas-renderer',
      '@pixi/canvas-display',
      '@pixi/canvas-graphics',
      '@pixi/canvas-sprite'
    ]
  },
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp'
    },
    fs: { strict: false }
  },
  build: { target: 'esnext', outDir: 'dist' },
  assetsInclude: ['**/*.wasm']
});