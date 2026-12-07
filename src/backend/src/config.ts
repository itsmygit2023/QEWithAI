/** Public development-only signing key. Never used unless NODE_ENV is exactly 'development'. */
const DEV_ONLY_JWT_SECRET = 'dev-only-insecure-jwt-key-not-for-deployment';

/**
 * Returns the JWT signing secret from `env`. JWT_SECRET is always required, except when NODE_ENV is
 * exactly 'development' (S-1, N-2 / NFR-2); tests must set JWT_SECRET themselves. Throws otherwise; the message never contains the secret.
 */
export function resolveJwtSecret(env: NodeJS.ProcessEnv): string {
  if (env.JWT_SECRET) return env.JWT_SECRET;
  if (env.NODE_ENV === 'development') return DEV_ONLY_JWT_SECRET;
  throw new Error("JWT_SECRET must be set (a default is only allowed when NODE_ENV is 'development')");
}

/** Throws when the environment is unsafe to run in. Call once at startup (fail fast). */
export function assertConfig(env: NodeJS.ProcessEnv): void {
  resolveJwtSecret(env);
}

/** Reads a positive integer from `env[name]`, or returns `fallback` when unset or invalid. */
export function readPositiveInt(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const value = Number(env[name]);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}
