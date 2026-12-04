import FormField, { INPUT_CLASS } from './FormField';

interface Props {
  label: string;
  name: string;
  placeholder: string;
  airports: string[];
  value: string;
  onChange: (value: string) => void;
  /** Airport chosen in the paired dropdown; it can't be picked here. */
  disabledValue?: string;
}

export default function AirportSelect({
  label, name, placeholder, airports, value, onChange, disabledValue,
}: Props) {
  const id = `airport-${name}`;
  return (
    <FormField label={label} htmlFor={id}>
      <select
        id={id}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className={INPUT_CLASS}
      >
        <option value="" disabled>{placeholder}</option>
        {airports.map((airport) => (
          <option key={airport} value={airport} disabled={airport === disabledValue}>
            {airport}
          </option>
        ))}
      </select>
    </FormField>
  );
}
