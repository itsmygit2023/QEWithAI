import { useNavigate } from 'react-router-dom';
import { isoDateFromToday } from '../utils/dates';

const ROUTES = [
  { from: 'New York (JFK)', to: 'Los Angeles (LAX)', price: 159 },
  { from: 'New York (JFK)', to: 'Chicago (ORD)', price: 99 },
  { from: 'London (LHR)', to: 'Paris (CDG)', price: 89 },
  { from: 'Dubai (DXB)', to: 'Singapore (SIN)', price: 399 },
];

const cityOf = (airport: string) => airport.split(' ')[0];

export default function PopularRoutes() {
  const navigate = useNavigate();

  function searchRoute(from: string, to: string) {
    const params = new URLSearchParams({
      origin: from,
      destination: to,
      departure_date: isoDateFromToday(7),
      passengers: '1',
    });
    navigate(`/flights?${params}`);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <h2 className="text-xl font-bold text-gray-800 mb-6">Popular routes</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {ROUTES.map((route) => (
          <button
            key={route.from + route.to}
            onClick={() => searchRoute(route.from, route.to)}
            className="bg-white border border-gray-200 rounded-xl p-4 text-left hover:border-blue-400 hover:shadow-md transition-all"
          >
            <div className="text-xs text-gray-500 mb-1">{cityOf(route.from)}</div>
            <div className="font-semibold text-gray-800 text-sm">→ {cityOf(route.to)}</div>
            <div className="text-blue-600 font-bold mt-2">from ${route.price}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
