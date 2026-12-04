import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

type Tab = 'flights' | 'hotels';

export default function Home() {
  const [tab, setTab] = useState<Tab>('flights');
  const navigate = useNavigate();

  const today = new Date().toISOString().split('T')[0];
  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
  const nextTwoWeeks = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];

  function handleFlightSearch(e: FormEvent<HTMLFormElement>) {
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

  function handleHotelSearch(e: FormEvent<HTMLFormElement>) {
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
    <div>
      {/* Hero */}
      <div className="bg-gradient-to-br from-blue-700 to-blue-900 text-white py-16 px-4 text-center">
        <h1 className="text-4xl font-bold mb-3">Find your next adventure</h1>
        <p className="text-blue-200 text-lg">Search and compare flights &amp; hotels in one place</p>
      </div>

      {/* Search box */}
      <div className="max-w-3xl mx-auto -mt-8 bg-white rounded-2xl shadow-xl p-6 mx-4">
        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-gray-200">
          <button
            onClick={() => setTab('flights')}
            className={`pb-3 px-4 font-semibold text-sm transition-colors border-b-2 ${
              tab === 'flights'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            ✈️ Flights
          </button>
          <button
            onClick={() => setTab('hotels')}
            className={`pb-3 px-4 font-semibold text-sm transition-colors border-b-2 ${
              tab === 'hotels'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            🏨 Hotels
          </button>
        </div>

        {tab === 'flights' ? (
          <form onSubmit={handleFlightSearch} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">From</label>
                <input
                  name="origin"
                  type="text"
                  placeholder="e.g. New York (JFK)"
                  defaultValue="New York (JFK)"
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">To</label>
                <input
                  name="destination"
                  type="text"
                  placeholder="e.g. Los Angeles (LAX)"
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Departure date</label>
                <input
                  name="departure_date"
                  type="date"
                  defaultValue={nextWeek}
                  min={today}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Passengers</label>
                <select
                  name="passengers"
                  defaultValue="1"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>{n} passenger{n > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors"
            >
              Search Flights
            </button>
          </form>
        ) : (
          <form onSubmit={handleHotelSearch} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">City</label>
              <input
                name="city"
                type="text"
                placeholder="e.g. New York, London, Paris"
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Check-in</label>
                <input
                  name="checkin"
                  type="date"
                  defaultValue={nextWeek}
                  min={today}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Check-out</label>
                <input
                  name="checkout"
                  type="date"
                  defaultValue={nextTwoWeeks}
                  min={today}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Guests</label>
                <select
                  name="guests"
                  defaultValue="1"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>{n} guest{n > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors"
            >
              Search Hotels
            </button>
          </form>
        )}
      </div>

      {/* Popular routes */}
      <div className="max-w-6xl mx-auto px-4 py-12">
        <h2 className="text-xl font-bold text-gray-800 mb-6">Popular routes</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { from: 'New York (JFK)', to: 'Los Angeles (LAX)', price: 159 },
            { from: 'New York (JFK)', to: 'Chicago (ORD)', price: 99 },
            { from: 'London (LHR)', to: 'Paris (CDG)', price: 89 },
            { from: 'Dubai (DXB)', to: 'Singapore (SIN)', price: 399 },
          ].map((route) => (
            <button
              key={route.from + route.to}
              onClick={() =>
                navigate(
                  `/flights?origin=${encodeURIComponent(route.from)}&destination=${encodeURIComponent(route.to)}&departure_date=${nextWeek}&passengers=1`
                )
              }
              className="bg-white border border-gray-200 rounded-xl p-4 text-left hover:border-blue-400 hover:shadow-md transition-all"
            >
              <div className="text-xs text-gray-500 mb-1">{route.from.split(' ')[0]}</div>
              <div className="font-semibold text-gray-800 text-sm">→ {route.to.split(' ')[0]}</div>
              <div className="text-blue-600 font-bold mt-2">from ${route.price}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
