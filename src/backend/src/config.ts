/** Throws when the environment is unsafe to run in (DRV-01: no default JWT secret in production). */
export function assertProductionConfig(env: NodeJS.ProcessEnv): void {
  if (env.NODE_ENV === 'production' && !env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set when NODE_ENV=production');
  }
}
