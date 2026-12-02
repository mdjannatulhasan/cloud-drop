import { defineConfig } from 'vite'
import { resolve } from 'path'

// Minified build of the core for a plain <script> tag (global `CloudDrop`), e.g. from unpkg or jsDelivr.
export default defineConfig({
  build: {
    emptyOutDir: false,
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      name: 'CloudDrop',
      formats: ['umd'],
      fileName: () => 'index.umd.js',
    },
    rollupOptions: { output: { exports: 'named' } },
    sourcemap: true,
    minify: 'terser',
  },
})
