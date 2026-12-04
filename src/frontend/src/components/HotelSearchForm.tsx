import { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { isoDateFromToday } from '../utils/dates';
import FormField, { INPUT_CLASS, PRIMARY_BUTTON_CLASS } from './FormField';

const GUEST_OPTIONS = [1, 2, 3, 4];

export default function HotelSearchForm() {
  const navigate = useNavigate();

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const params = new URLSearchParams({
      city: form.get('city') as string,
      checkin: form.get('checkin') as string,
      checkout: form.get('checkout') as string,
      guests: form.get('guests') as string,
    });
    navigate(`/hotels?${params}`);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField label="City" htmlFor="city">
        <input
          id="city"
          name="city"
          type="text"
          placeholder="e.g. New York, London, Paris"
          required
          className={INPUT_CLASS}
        />
      </FormField>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <FormField label="Check-in" htmlFor="checkin">
          <input
            id="checkin"
            name="checkin"
            type="date"
            defaultValue={isoDateFromToday(7)}
            min={isoDateFromToday()}
            required
            className={INPUT_CLASS}
          />
        </FormField>
        <FormField label="Check-out" htmlFor="checkout">
          <input
            id="checkout"
            name="checkout"
            type="date"
            defaultValue={isoDateFromToday(14)}
            min={isoDateFromToday()}
            required
            className={INPUT_CLASS}
          />
        </FormField>
        <FormField label="Guests" htmlFor="guests">
          <select id="guests" name="guests" defaultValue="1" className={INPUT_CLASS}>
            {GUEST_OPTIONS.map((n) => (
              <option key={n} value={n}>{n} guest{n > 1 ? 's' : ''}</option>
            ))}
          </select>
        </FormField>
      </div>
      <button type="submit" className={PRIMARY_BUTTON_CLASS}>Search Hotels</button>
    </form>
  );
}
