import { describe, it, expect } from 'vitest';
import { assertProductionConfig } from '../src/config';

describe('assertProductionConfig (DRV-01, NFR-2)', () => {
  it('throws in production when JWT_SECRET is unset', () => {
    expect(() => assertProductionConfig({ NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);
  });

  it('throws in production when JWT_SECRET is empty', () => {
    expect(() => assertProductionConfig({ NODE_ENV: 'production', JWT_SECRET: '' })).toThrow(/JWT_SECRET/);
  });

  it('passes in production when JWT_SECRET is set', () => {
    expect(() => assertProductionConfig({ NODE_ENV: 'production', JWT_SECRET: 'x' })).not.toThrow();
  });

  it.each([{}, { NODE_ENV: 'development' }, { NODE_ENV: 'test' }])('passes outside production (%j)', (env) => {
    expect(() => assertProductionConfig(env)).not.toThrow();
  });
});
