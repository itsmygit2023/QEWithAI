import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getAirports } from '../api';
import { isoDateFromToday } from '../utils/dates';
import AirportSelect from './AirportSelect';
import FormField, { INPUT_CLASS, PRIMARY_BUTTON_CLASS } from './FormField';

const PASSENGER_OPTIONS = [1, 2, 3, 4, 5, 6];

export default function FlightSearchForm() {
  const [origin, setOrigin] = useState('New York (JFK)');
  const [destination, setDestination] = useState('');
  const navigate = useNavigate();
  const { data: airports = [] } = useQuery({ queryKey: ['airports'], queryFn: getAirports });

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const params = new URLSearchParams({
      origin: form.get('origin') as string,
      destination: form.get('destination') as string,
      departure_date: form.get('departure_date') as string,
      passengers: form.get('passengers') as string,
    });
    navigate(`/flights?${params}`);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <AirportSelect
          label="From"
          name="origin"
          placeholder="Select origin"
          airports={airports}
          value={origin}
          onChange={setOrigin}
          disabledValue={destination}
        />
        <AirportSelect
          label="To"
          name="destination"
          placeholder="Select destination"
          airports={airports}
          value={destination}
          onChange={setDestination}
          disabledValue={origin}
        />
        <FormField label="Departure date" htmlFor="departure_date">
          <input
            id="departure_date"
            name="departure_date"
            type="date"
            defaultValue={isoDateFromToday(7)}
            min={isoDateFromToday()}
            required
            className={INPUT_CLASS}
          />
        </FormField>
        <FormField label="Passengers" htmlFor="passengers">
          <select id="passengers" name="passengers" defaultValue="1" className={INPUT_CLASS}>
            {PASSENGER_OPTIONS.map((n) => (
              <option key={n} value={n}>{n} passenger{n > 1 ? 's' : ''}</option>
            ))}
          </select>
        </FormField>
      </div>
      <button type="submit" className={PRIMARY_BUTTON_CLASS}>Search Flights</button>
    </form>
  );
}
