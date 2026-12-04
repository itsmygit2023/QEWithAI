import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { searchFlights } from '../api';
import FlightCard from '../components/FlightCard';
import ResultsLayout, { ResultsState } from '../components/ResultsLayout';

export default function FlightResults() {
  const [params] = useSearchParams();
  const origin = params.get('origin') ?? '';
  const destination = params.get('destination') ?? '';
  const departure_date = params.get('departure_date') ?? '';
  const passengers = parseInt(params.get('passengers') ?? '1', 10) || 1;
  const canSearch = Boolean(origin && destination);

  const { data, isLoading, error } = useQuery({
    queryKey: ['flights', origin, destination, departure_date, passengers],
    queryFn: () => searchFlights({ origin, destination, departure_date, passengers }),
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
    >
      {flights.map((flight) => (
        <FlightCard key={flight.id} flight={flight} passengers={passengers} />
      ))}
    </ResultsLayout>
  );
}
