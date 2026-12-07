import { searchFlights } from '../api';
import FlightCard from '../components/FlightCard';
import SortFilter, { Control } from '../components/SortFilter';
import { useParamSetter } from '../components/useParamSetter';
import { useCountParam, useResultsQuery, useUrlParams } from '../components/useResultsQuery';
import ResultsLayout from '../components/ResultsLayout';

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
  const setParam = useParamSetter();
  const { origin, destination, departure_date, sort, stops, min_price, max_price } = useUrlParams({
    origin: '', destination: '', departure_date: '', sort: 'price_asc', stops: 'any', min_price: '', max_price: '',
  });
  const passengers = useCountParam('passengers');

  const { data, items: flights, state } = useResultsQuery(
    'flights',
    { origin, destination, departure_date, passengers, sort, stops, min_price, max_price },
    searchFlights,
    Boolean(origin && destination),
    (result) => result.flights
  );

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
