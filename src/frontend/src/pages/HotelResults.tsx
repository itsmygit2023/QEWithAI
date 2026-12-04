import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { searchHotels } from '../api';
import HotelCard from '../components/HotelCard';
import ResultsLayout, { ResultsState } from '../components/ResultsLayout';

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

  const hotels = data?.hotels ?? [];
  const state: ResultsState = !city ? 'prompt'
    : isLoading ? 'loading'
    : error ? 'error'
    : hotels.length === 0 ? 'empty'
    : 'ready';

  return (
    <ResultsLayout
      title={`Hotels in ${city}`}
      subtitle={`${checkin} – ${checkout} · ${guests} guest${guests > 1 ? 's' : ''}`}
      state={state}
      messages={{
        prompt: 'Enter a city to search.',
        loading: 'Searching hotels…',
        empty: data?.message ?? 'No hotels found.',
      }}
    >
      {hotels.map((hotel) => (
        <HotelCard key={hotel.id} hotel={hotel} nights={data?.nights ?? 1} guests={guests} />
      ))}
    </ResultsLayout>
  );
}
