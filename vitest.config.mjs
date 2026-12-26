import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const at = (path) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      // Next's router needs a running app, so tests use a small in-memory stand-in
      'next/link': at('./src/test/link.jsx'),
      'next/navigation': at('./src/test/navigation.js'),
      '@': at('./src'),
    },
  },
  test: { environment: 'jsdom' },
})
