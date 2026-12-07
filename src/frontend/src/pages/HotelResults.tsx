import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { searchHotels } from '../api';
import HotelCard from '../components/HotelCard';
import SortFilter, { Control } from '../components/SortFilter';
import { useParamSetter } from '../components/useParamSetter';
import ResultsLayout, { ResultsState } from '../components/ResultsLayout';

/** Amenity names present in the hotel seed data; matching on the API is case-insensitive. */
const AMENITY_OPTIONS = ['WiFi', 'Pool', 'Spa', 'Gym', 'Restaurant', 'Bar', 'Parking', 'Breakfast included'];

const CONTROLS = (sort: string, maxPrice: string, freeCancellation: string, amenities: string): Control[] => [
  {
    kind: 'select', name: 'sort', label: 'Sort by', value: sort,
    options: [
      { value: 'price', label: 'Price: low to high' },
      { value: 'stars', label: 'Star rating: highest' },
    ],
  },
  { kind: 'number', name: 'max_price', label: 'Max price per night', value: maxPrice },
  { kind: 'checkbox', name: 'free_cancellation', label: 'Free cancellation', value: freeCancellation },
  { kind: 'checkboxes', name: 'amenities', label: 'Amenities', value: amenities, options: AMENITY_OPTIONS },
];

export default function HotelResults() {
  const [params] = useSearchParams();
  const setParam = useParamSetter();
  const sort = params.get('sort') ?? 'price';
  const max_price = params.get('max_price') ?? '';
  const free_cancellation = params.get('free_cancellation') ?? '';
  const amenities = params.get('amenities') ?? '';
  const city = params.get('city') ?? '';
  const checkin = params.get('checkin') ?? '';
  const checkout = params.get('checkout') ?? '';
  const guests = parseInt(params.get('guests') ?? '1', 10) || 1;

  const { data, isLoading, error } = useQuery({
    queryKey: ['hotels', city, checkin, checkout, guests, sort, max_price, free_cancellation, amenities],
    queryFn: () => searchHotels({ city, checkin, checkout, guests, sort, max_price, free_cancellation, amenities }),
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
      controls={
        <SortFilter
          legend="Sort and filter hotels"
          controls={CONTROLS(sort, max_price, free_cancellation, amenities)}
          onChange={setParam}
        />
      }
    >
      {hotels.map((hotel) => (
        <HotelCard key={hotel.id} hotel={hotel} nights={data?.nights ?? 1} guests={guests} />
      ))}
    </ResultsLayout>
  );
}
