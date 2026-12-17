import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Menu, Sparkles, UserCircle2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-lavender text-plum font-semibold'
        : 'text-plum-700 hover:bg-lavender/60 hover:text-plum'
    }`;

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'border-b border-lavender-300/70 bg-offwhite/90 shadow-card backdrop-blur-md'
          : 'border-b border-transparent bg-offwhite/75 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="group flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-lilac to-blush text-plum shadow-card transition-transform duration-300 group-hover:scale-105">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="font-display text-xl font-extrabold tracking-tight text-plum">
            Evénto
          </span>
        </Link>

        {/* Simplified Desktop Nav: Home, Explore Events, My Bookings */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1.5 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/explore" className={navLinkClass}>
            Explore Events
          </NavLink>
          <NavLink to="/dashboard/user" className={navLinkClass}>
            My Bookings
          </NavLink>
        </nav>

        {/* Auth / Account Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated ? (
            <>
              {(user?.role === 'organizer' || user?.role === 'admin') && (
                <Link
                  to="/dashboard/organizer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-lavender-300 bg-white px-3.5 py-2 text-xs font-semibold text-plum transition-colors hover:bg-lavender-100"
                >
                  <LayoutDashboard className="h-3.5 w-3.5 text-lilac-700" />
                  Organizer Studio
                </Link>
              )}
              <Link
                to="/dashboard/user"
                className="inline-flex items-center gap-2 rounded-xl bg-lavender/70 px-3 py-2 text-xs font-semibold text-plum transition-colors hover:bg-lavender"
              >
                <UserCircle2 className="h-4 w-4 text-plum-700" />
                <span className="max-w-[110px] truncate">{user?.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                className="btn-ghost px-2.5 py-2 text-xs text-plum-700 hover:text-plum"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link to="/auth" className="btn-dark px-5 py-2 text-xs">
              Login / Signup
            </Link>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-lavender-300 bg-white text-plum md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-lavender-300/60 bg-white px-4 pb-5 pt-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/explore" className={navLinkClass}>
              Explore Events
            </NavLink>
            <NavLink to="/dashboard/user" className={navLinkClass}>
              My Bookings
            </NavLink>
            {isAuthenticated && (user?.role === 'organizer' || user?.role === 'admin') && (
              <NavLink to="/dashboard/organizer" className={navLinkClass}>
                Organizer Studio
              </NavLink>
            )}

            <div className="mt-3 border-t border-lavender-200 pt-3">
              {isAuthenticated ? (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-plum">{user?.name}</p>
                    <p className="text-xs capitalize text-plum-500">{user?.role}</p>
                  </div>
                  <button type="button" onClick={handleLogout} className="btn-secondary px-4 py-2 text-xs">
                    Sign Out
                  </button>
                </div>
              ) : (
                <Link to="/auth" className="btn-dark w-full text-center">
                  Login / Signup
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
