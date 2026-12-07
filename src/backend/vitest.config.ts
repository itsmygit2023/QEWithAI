import { defineConfig } from 'vitest/config';

// N-2 / NFR-2: the public dev JWT key is only valid under NODE_ENV=development, so tests set an explicit,
// non-secret throwaway value (never used outside the test process).
export default defineConfig({
  test: { env: { JWT_SECRET: 'vitest-only-throwaway-signing-value' } },
});
