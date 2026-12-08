import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ResultsState } from '../components/ResultsLayout';

/** Reads each named URL param, falling back to its default (D-1: single place for param reads). */
export function useUrlParams<D extends Record<string, string>>(defaults: D): D {
  const [params] = useSearchParams();
  return Object.fromEntries(
    Object.entries(defaults).map(([name, fallback]) => [name, params.get(name) ?? fallback])
  ) as D;
}

/** Reads a positive integer URL param (e.g. passengers), defaulting to 1. */
export function useCountParam(name: string): number {
  const [params] = useSearchParams();
  return parseInt(params.get(name) ?? '1', 10) || 1;
}

interface StateInput {
  canSearch: boolean;
  isLoading: boolean;
  hasError: boolean;
  count: number;
}

export function deriveResultsState({ canSearch, isLoading, hasError, count }: StateInput): ResultsState {
  if (!canSearch) return 'prompt';
  if (isLoading) return 'loading';
  if (hasError) return 'error';
  return count === 0 ? 'empty' : 'ready';
}

/**
 * Runs a search query whose cache key is built from `params`, so a new filter can never be
 * forgotten in the key, and derives the page state.
 */
export function useResultsQuery<P extends object, R, T>(
  name: string,
  params: P,
  fetcher: (params: P) => Promise<R>,
  canSearch: boolean,
  itemsOf: (result: R) => T[]
) {
  const { data, isLoading, error } = useQuery({
    queryKey: [name, ...Object.values(params)],
    queryFn: () => fetcher(params),
    enabled: canSearch,
  });
  const items = data ? itemsOf(data) : [];
  const state = deriveResultsState({ canSearch, isLoading, hasError: Boolean(error), count: items.length });
  return { data, items, state };
}
