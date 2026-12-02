import { defineConfig } from 'vitest/config'

export default defineConfig({
  envDir: false,
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 70 }
    }
  }
})
