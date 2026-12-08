import { describe, it, expect } from 'vitest';
import { deriveResultsState } from './useResultsQuery';

const base = { canSearch: true, isLoading: false, hasError: false, count: 1 };

// D-1 refactor guard: the shared state derivation keeps the original precedence.
describe('deriveResultsState (FR-2 / FR-3 / NFR-5, QWAC-2 / QWAC-3)', () => {
  it.each([
    ['prompt when the search is not possible', { canSearch: false, isLoading: true, hasError: true }, 'prompt'],
    ['loading while fetching', { isLoading: true }, 'loading'],
    ['error when the request failed', { hasError: true }, 'error'],
    ['empty when there are no items', { count: 0 }, 'empty'],
    ['ready when there are items', {}, 'ready'],
  ])('%s', (_name, override, expected) => {
    expect(deriveResultsState({ ...base, ...override })).toBe(expected);
  });
});
