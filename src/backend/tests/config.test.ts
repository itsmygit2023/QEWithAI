import { describe, it, expect } from 'vitest';
import { assertConfig, resolveJwtSecret, readPositiveInt } from '../src/config';

describe('assertConfig (S-1 / NFR-2, DRV-01)', () => {
  it.each(['production', 'staging', 'prod', 'test', ''])('throws when JWT_SECRET is unset and NODE_ENV=%j', (nodeEnv) => {
    expect(() => assertConfig({ NODE_ENV: nodeEnv })).toThrow(/JWT_SECRET/);
  });

  it('throws when both NODE_ENV and JWT_SECRET are unset', () => {
    expect(() => assertConfig({})).toThrow(/JWT_SECRET/);
  });

  it('throws in production when JWT_SECRET is empty', () => {
    expect(() => assertConfig({ NODE_ENV: 'production', JWT_SECRET: '' })).toThrow(/JWT_SECRET/);
  });

  it('passes when JWT_SECRET is set, in any environment', () => {
    expect(() => assertConfig({ NODE_ENV: 'production', JWT_SECRET: 'x' })).not.toThrow();
  });

  it('allows the dev default only when NODE_ENV=development', () => {
    expect(() => assertConfig({ NODE_ENV: 'development' })).not.toThrow();
  });

  it('N-2 / NFR-2: rejects the dev default under NODE_ENV=test without JWT_SECRET', () => {
    expect(() => resolveJwtSecret({ NODE_ENV: 'test' })).toThrow(/JWT_SECRET/);
  });

  it('N-2 / NFR-2: NODE_ENV=test works when JWT_SECRET is set explicitly', () => {
    expect(resolveJwtSecret({ NODE_ENV: 'test', JWT_SECRET: 'explicit' })).toBe('explicit');
  });
});

describe('resolveJwtSecret (S-1 / NFR-2)', () => {
  it('prefers the configured secret', () => {
    expect(resolveJwtSecret({ NODE_ENV: 'development', JWT_SECRET: 'configured' })).toBe('configured');
  });

  it('error message never contains a secret value', () => {
    expect(() => resolveJwtSecret({ NODE_ENV: 'production' })).toThrow(/^(?!.*dev-only).*$/);
  });
});

describe('readPositiveInt', () => {
  it.each([[{}, 5], [{ X: 'abc' }, 5], [{ X: '0' }, 5], [{ X: '-2' }, 5], [{ X: '1.5' }, 5]])('falls back for %j', (env, want) => {
    expect(readPositiveInt(env, 'X', 5)).toBe(want);
  });

  it('reads a valid positive integer', () => {
    expect(readPositiveInt({ X: '7' }, 'X', 5)).toBe(7);
  });
});
