import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { searchFlights } from '../api';
import FlightCard from '../components/FlightCard';

export default function FlightResults() {
  const [params] = useSearchParams();
  const origin = params.get('origin') ?? '';
  const destination = params.get('destination') ?? '';
  const departure_date = params.get('departure_date') ?? '';
  const passengers = parseInt(params.get('passengers') ?? '1', 10) || 1;

  const { data, isLoading, error } = useQuery({
    queryKey: ['flights', origin, destination, departure_date, passengers],
    queryFn: () => searchFlights({ origin, destination, departure_date, passengers }),
    enabled: Boolean(origin && destination),
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Link to="/" className="text-sm text-blue-600 hover:underline">← New search</Link>
      <h1 className="text-2xl font-bold text-gray-900 mt-2">
        {origin} → {destination}
      </h1>
      <p className="text-sm text-gray-500 mb-6">
        {departure_date} · {passengers} passenger{passengers > 1 ? 's' : ''}
      </p>

      {!origin || !destination ? (
        <p className="text-gray-600">Enter an origin and destination to search.</p>
      ) : isLoading ? (
        <p className="text-gray-600">Searching flights…</p>
      ) : error ? (
        <p className="text-red-600">Something went wrong while searching. Please try again.</p>
      ) : data && data.flights.length === 0 ? (
        <p className="text-gray-600">{data.message ?? 'No flights found.'}</p>
      ) : (
        <div className="space-y-4">
          {data?.flights.map((flight) => (
            <FlightCard key={flight.id} flight={flight} passengers={passengers} />
          ))}
        </div>
      )}
    </div>
  );
}
