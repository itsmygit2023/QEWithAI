import { Flight, NotFound } from '../types';

interface Props {
  flight: Flight;
  passengers: number;
}

function formatTime(isoString: string) {
  return new Date(isoString).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  });
}

function formatDuration(minutes: number | NotFound) {
  if (typeof minutes !== 'number') return minutes;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}

export default function FlightCard({ flight, passengers }: Props) {
  const totalPrice = flight.price * passengers;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-300 hover:shadow-md transition-all">
      <div className="flex items-center justify-between gap-4">
        {/* Airline */}
        <div className="w-28 shrink-0">
          <div className="font-semibold text-sm text-gray-800">{flight.airline}</div>
          <div className="text-xs text-gray-500 mt-0.5">{flight.cabin_class}</div>
        </div>

        {/* Route + times */}
        <div className="flex-1 flex items-center gap-3">
          <div className="text-center">
            <div className="text-xl font-bold text-gray-900">{formatTime(flight.departure_at)}</div>
            <div className="text-xs text-gray-500 mt-0.5">{flight.origin.split('(')[1]?.replace(')', '') || flight.origin}</div>
          </div>
          <div className="flex-1 flex flex-col items-center text-xs text-gray-600">
            <span>{formatDuration(flight.duration_minutes)}</span>
            <div className="w-full border-t border-gray-300 my-1 relative">
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-white px-1 text-gray-600">✈</span>
            </div>
            <span>{flight.stops === 0 ? 'Nonstop' : `${flight.stops} stop`}</span>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-gray-900">{formatTime(flight.arrival_at)}</div>
            <div className="text-xs text-gray-500 mt-0.5">{flight.destination.split('(')[1]?.replace(')', '') || flight.destination}</div>
          </div>
        </div>

        {/* Price */}
        <div className="text-right shrink-0">
          <div className="text-2xl font-bold text-blue-600">${flight.price}</div>
          {passengers > 1 && (
            <div className="text-xs text-gray-500">Total: ${totalPrice}</div>
          )}
          <div className="text-xs text-gray-600 mt-0.5">per person</div>
          <div className="text-xs text-green-600 mt-1">{flight.seats_available} seats left</div>
          <button className="mt-2 bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors">
            Select
          </button>
        </div>
      </div>
    </div>
  );
}
