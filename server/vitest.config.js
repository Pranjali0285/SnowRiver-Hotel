import { defineConfig } from 'vitest/config'

// The first run of the database tests downloads a MongoDB engine (about 100 MB), so the hooks
// are given plenty of time.
export default defineConfig({
  test: { testTimeout: 30_000, hookTimeout: 180_000 },
})
