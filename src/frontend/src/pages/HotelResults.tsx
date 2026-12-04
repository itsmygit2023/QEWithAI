import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { searchHotels } from '../api';
import HotelCard from '../components/HotelCard';

export default function HotelResults() {
  const [params] = useSearchParams();
  const city = params.get('city') ?? '';
  const checkin = params.get('checkin') ?? '';
  const checkout = params.get('checkout') ?? '';
  const guests = parseInt(params.get('guests') ?? '1', 10) || 1;

  const { data, isLoading, error } = useQuery({
    queryKey: ['hotels', city, checkin, checkout, guests],
    queryFn: () => searchHotels({ city, checkin, checkout, guests }),
    enabled: Boolean(city),
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Link to="/" className="text-sm text-blue-600 hover:underline">← New search</Link>
      <h1 className="text-2xl font-bold text-gray-900 mt-2">Hotels in {city}</h1>
      <p className="text-sm text-gray-500 mb-6">
        {checkin} – {checkout} · {guests} guest{guests > 1 ? 's' : ''}
      </p>

      {!city ? (
        <p className="text-gray-600">Enter a city to search.</p>
      ) : isLoading ? (
        <p className="text-gray-600">Searching hotels…</p>
      ) : error ? (
        <p className="text-red-600">Something went wrong while searching. Please try again.</p>
      ) : data && data.hotels.length === 0 ? (
        <p className="text-gray-600">{data.message ?? 'No hotels found.'}</p>
      ) : (
        <div className="space-y-4">
          {data?.hotels.map((hotel) => (
            <HotelCard key={hotel.id} hotel={hotel} nights={data.nights} guests={guests} />
          ))}
        </div>
      )}
    </div>
  );
}
