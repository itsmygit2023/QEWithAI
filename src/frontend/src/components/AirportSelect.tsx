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
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <select
        id={id}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="" disabled>{placeholder}</option>
        {airports.map((airport) => (
          <option key={airport} value={airport} disabled={airport === disabledValue}>
            {airport}
          </option>
        ))}
      </select>
    </div>
  );
}
