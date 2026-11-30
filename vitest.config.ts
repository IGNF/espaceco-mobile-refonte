import path from 'path'
import { defineConfig } from 'vitest/config'

// Unit tests run in Node: they cover plain functions, without a browser or a device.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
})
