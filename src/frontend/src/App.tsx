import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Home from './pages/Home';
import FlightResults from './pages/FlightResults';
import HotelResults from './pages/HotelResults';
import Auth from './pages/Auth';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/flights" element={<FlightResults />} />
            <Route path="/hotels" element={<HotelResults />} />
            <Route path="/auth" element={<Auth />} />
          </Routes>
        </main>
        <footer className="bg-gray-800 text-gray-400 text-center py-4 text-sm">
          © 2026 TripFind – Find and compare flights &amp; hotels in one place
        </footer>
      </div>
    </BrowserRouter>
  );
}
