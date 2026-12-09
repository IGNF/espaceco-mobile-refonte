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
    // @ign/mobile-core imports 'ol/style' without extension, which Node refuses: let Vite resolve it.
    server: { deps: { inline: ['@ign/mobile-core'] } },
    // On GitHub Actions: errors shown on the code, and the list of the tests in the summary page of the run.
    reporters: process.env.GITHUB_ACTIONS
      ? ['default', ['github-actions', { jobSummary: { enabled: false } }], './tests/reporters/vitestSummaryReporter.ts']
      : ['default'],
  },
})
