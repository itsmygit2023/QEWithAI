import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { searchFlights } from '../api';
import FlightCard from '../components/FlightCard';
import SortFilter, { Control } from '../components/SortFilter';
import { useParamSetter } from '../components/useParamSetter';
import ResultsLayout, { ResultsState } from '../components/ResultsLayout';

const CONTROLS = (sort: string, stops: string, minPrice: string, maxPrice: string): Control[] => [
  {
    kind: 'select', name: 'sort', label: 'Sort by', value: sort,
    options: [
      { value: 'price_asc', label: 'Price: low to high' },
      { value: 'price_desc', label: 'Price: high to low' },
      { value: 'duration', label: 'Duration: shortest' },
    ],
  },
  {
    kind: 'select', name: 'stops', label: 'Stops', value: stops,
    options: [
      { value: 'any', label: 'Any' },
      { value: 'direct', label: 'Direct' },
      { value: '1', label: '1 stop' },
    ],
  },
  { kind: 'number', name: 'min_price', label: 'Min price', value: minPrice },
  { kind: 'number', name: 'max_price', label: 'Max price', value: maxPrice },
];

export default function FlightResults() {
  const [params] = useSearchParams();
  const origin = params.get('origin') ?? '';
  const destination = params.get('destination') ?? '';
  const departure_date = params.get('departure_date') ?? '';
  const passengers = parseInt(params.get('passengers') ?? '1', 10) || 1;
  const setParam = useParamSetter();
  const sort = params.get('sort') ?? 'price_asc';
  const stops = params.get('stops') ?? 'any';
  const min_price = params.get('min_price') ?? '';
  const max_price = params.get('max_price') ?? '';
  const canSearch = Boolean(origin && destination);

  const { data, isLoading, error } = useQuery({
    queryKey: ['flights', origin, destination, departure_date, passengers, sort, stops, min_price, max_price],
    queryFn: () => searchFlights({ origin, destination, departure_date, passengers, sort, stops, min_price, max_price }),
    enabled: canSearch,
  });

  const flights = data?.flights ?? [];
  const state: ResultsState = !canSearch ? 'prompt'
    : isLoading ? 'loading'
    : error ? 'error'
    : flights.length === 0 ? 'empty'
    : 'ready';

  return (
    <ResultsLayout
      title={`${origin} → ${destination}`}
      subtitle={`${departure_date} · ${passengers} passenger${passengers > 1 ? 's' : ''}`}
      state={state}
      messages={{
        prompt: 'Enter an origin and destination to search.',
        loading: 'Searching flights…',
        empty: data?.message ?? 'No flights found.',
      }}
      controls={<SortFilter legend="Sort and filter flights" controls={CONTROLS(sort, stops, min_price, max_price)} onChange={setParam} />}
    >
      {flights.map((flight) => (
        <FlightCard key={flight.id} flight={flight} passengers={passengers} />
      ))}
    </ResultsLayout>
  );
}
