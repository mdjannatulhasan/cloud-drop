/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import dts from 'vite-plugin-dts'
import { resolve } from 'path'

// ESM + CommonJS builds of the two entries: 'cloud-drop' (no React) and 'cloud-drop/react'.
// The browser <script> build is in vite.umd.config.ts.
export default defineConfig({
  plugins: [react(), dts({ include: ['src'], exclude: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'src/test'] })],
  build: {
    lib: {
      entry: { index: resolve(import.meta.dirname, 'src/index.ts'), react: resolve(import.meta.dirname, 'src/react/index.ts') },
      formats: ['es', 'cjs'],
      fileName: (format, name) => `${name}.${format === 'es' ? 'mjs' : 'cjs'}`,
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
      output: { exports: 'named' },
    },
    sourcemap: true,
    minify: false,
  },
  test: {
    environment: 'jsdom',
  },
})
