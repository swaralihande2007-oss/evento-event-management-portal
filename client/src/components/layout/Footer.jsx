import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Footer() {
  const year = new Date().getFullYear();
  const { user } = useAuth();

  return (
    <footer className="mt-20 border-t border-lavender-300/60 bg-white/80">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-lilac to-blush text-plum">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-display text-lg font-extrabold text-plum">Evénto</span>
          </Link>
          <p className="mt-2 text-xs text-plum-500">
            Discover. Plan. Celebrate. · Curated gatherings &amp; QR passes.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-plum-700">
          <Link to="/" className="hover:text-plum">
            Home
          </Link>
          <Link to="/explore" className="hover:text-plum">
            Explore Events
          </Link>
          <Link to="/dashboard/user" className="hover:text-plum">
            My Bookings
          </Link>
          <Link to="/dashboard/organizer" className="hover:text-plum">
            Organizer Dashboard
          </Link>
          <Link to="/about" className="hover:text-plum">
            About &amp; Contact
          </Link>
          <Link
            to={user?.role === 'admin' ? '/dashboard/admin' : '/auth'}
            className="text-plum-400 hover:text-plum"
          >
            Admin Portal
          </Link>
        </nav>
      </div>

      <div className="border-t border-lavender-200/70 py-4 text-center text-xs text-plum-400">
        © {year} Evénto – Discover. Plan. Celebrate.
      </div>
    </footer>
  );
}
