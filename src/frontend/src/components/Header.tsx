import { Link, useNavigate } from 'react-router-dom';

export default function Header() {
  const navigate = useNavigate();
  const user = (() => {
    try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; }
  })();

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
    window.location.reload();
  }

  return (
    <header className="bg-blue-700 text-white shadow-md">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="text-2xl font-bold tracking-tight hover:text-blue-200 transition-colors">
          ✈️ TripFind
        </Link>
        <nav className="flex items-center gap-4 text-sm font-medium">
          <Link to="/" className="hover:text-blue-200 transition-colors">Search</Link>
          {user ? (
            <>
              <span className="text-blue-200">Hi, {user.name}</span>
              <button
                onClick={handleLogout}
                className="bg-blue-600 hover:bg-blue-500 px-3 py-1.5 rounded-md transition-colors"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="bg-white text-blue-700 hover:bg-blue-50 px-3 py-1.5 rounded-md font-semibold transition-colors"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
