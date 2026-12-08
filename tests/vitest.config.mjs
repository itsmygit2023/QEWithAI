import path from 'node:path';

// Root /tests reuse the backend's installed dependencies (no separate install needed).
// Plain object (no defineConfig import) so the config loads from outside src/backend.
const dir = import.meta.dirname;
const nm = (pkg) => path.resolve(dir, '../src/backend/node_modules', pkg);

export default {
  root: dir,
  resolve: { alias: { supertest: nm('supertest'), vitest: nm('vitest') } },
  server: { fs: { strict: false } },
  test: { include: ['*.test.ts'], env: { JWT_SECRET: 'vitest-only-throwaway-signing-value' } },
};
