import { useState } from 'react';
import FlightSearchForm from '../components/FlightSearchForm';
import HotelSearchForm from '../components/HotelSearchForm';
import PopularRoutes from '../components/PopularRoutes';

type Tab = 'flights' | 'hotels';

const TABS: { id: Tab; label: string }[] = [
  { id: 'flights', label: '✈️ Flights' },
  { id: 'hotels', label: '🏨 Hotels' },
];

export default function Home() {
  const [tab, setTab] = useState<Tab>('flights');

  return (
    <div>
      <div className="bg-gradient-to-br from-blue-700 to-blue-900 text-white py-16 px-4 text-center">
        <h1 className="text-4xl font-bold mb-3">Find your next adventure</h1>
        <p className="text-blue-200 text-lg">Search and compare flights &amp; hotels in one place</p>
      </div>

      <div className="max-w-3xl mx-auto -mt-8 bg-white rounded-2xl shadow-xl p-6 mx-4">
        <div className="flex gap-2 mb-6 border-b border-gray-200">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`pb-3 px-4 font-semibold text-sm transition-colors border-b-2 ${
                tab === id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'flights' ? <FlightSearchForm /> : <HotelSearchForm />}
      </div>

      <PopularRoutes />
    </div>
  );
}
