import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, Mail, Sparkles, User, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';

  const [mode, setMode] = useState(initialMode);
  const [role, setRole] = useState('user');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { login, signup, isAuthenticated, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMode(searchParams.get('mode') === 'signup' ? 'signup' : 'login');
  }, [searchParams]);

  useEffect(() => {
    if (isAuthenticated && user) {
      const target =
        location.state?.from?.pathname ||
        (user.role === 'admin'
          ? '/dashboard/admin'
          : user.role === 'organizer'
          ? '/dashboard/organizer'
          : '/dashboard/user');
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, user, navigate, location.state]);

  const fillDemoAccount = (demoEmail) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('Evento@123');
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        await signup({
          name,
          email,
          password,
          role,
          phone,
          city,
          organizationName: role === 'organizer' ? organizationName : '',
        });
      }
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed.');
      toast.error(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-enter mx-auto flex min-h-[78vh] max-w-xl items-center px-4 py-12 sm:px-6">
      <div className="surface-card w-full p-6 sm:p-10">
        <div className="mb-6 text-center">
          <span className="badge-pill">
            <Sparkles className="h-3.5 w-3.5 text-lilac-700" />
            Evénto Account
          </span>
          <h1 className="mt-3 font-display text-2xl font-extrabold text-plum sm:text-3xl">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="mt-1 text-sm text-plum-500">
            {mode === 'login'
              ? 'Sign in to view your bookings or manage your events.'
              : 'Join Evénto as an attendee or event organizer.'}
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl bg-lavender-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`rounded-xl py-2 text-sm font-semibold transition-all ${
              mode === 'login'
                ? 'bg-white text-plum shadow-sm'
                : 'text-plum-500 hover:text-plum'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMsg('');
            }}
            className={`rounded-xl py-2 text-sm font-semibold transition-all ${
              mode === 'signup'
                ? 'bg-white text-plum shadow-sm'
                : 'text-plum-500 hover:text-plum'
            }`}
          >
            Sign Up
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('user')}
                  className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left transition-all ${
                    role === 'user'
                      ? 'border-lilac-600 bg-lavender/60 text-plum'
                      : 'border-lavender-200 bg-offwhite text-plum-500'
                  }`}
                >
                  <User className="h-4 w-4 shrink-0 text-lilac-700" />
                  <div>
                    <p className="text-xs font-bold text-plum">Attendee</p>
                    <p className="text-[11px] text-plum-500">Book tickets</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('organizer')}
                  className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left transition-all ${
                    role === 'organizer'
                      ? 'border-lilac-600 bg-lavender/60 text-plum'
                      : 'border-lavender-200 bg-offwhite text-plum-500'
                  }`}
                >
                  <UserCheck className="h-4 w-4 shrink-0 text-lilac-700" />
                  <div>
                    <p className="text-xs font-bold text-plum">Organizer</p>
                    <p className="text-[11px] text-plum-500">Host events</p>
                  </div>
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="auth-name" className="mb-1 block text-xs font-medium text-plum-700">
                    Full Name *
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aria Vance"
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="auth-city" className="mb-1 block text-xs font-medium text-plum-700">
                    City
                  </label>
                  <input
                    id="auth-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="New York"
                    className="input-field"
                  />
                </div>
              </div>

              {role === 'organizer' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="auth-org" className="mb-1 block text-xs font-medium text-plum-700">
                      Organization Name
                    </label>
                    <input
                      id="auth-org"
                      type="text"
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      placeholder="Luminary Productions"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-phone" className="mb-1 block text-xs font-medium text-plum-700">
                      Phone
                    </label>
                    <input
                      id="auth-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (212) 555-0190"
                      className="input-field"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-plum-700">
              Email Address *
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-400" />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field pl-10"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-plum-700">
              Password *
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-400" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="input-field pl-10 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-plum-400 hover:text-plum"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-dark w-full py-3 text-sm">
            {submitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>

        {/* Subtle Demo Quick Fill */}
        <div className="mt-6 border-t border-lavender-200 pt-5">
          <p className="text-center text-[11px] font-medium text-plum-400">
            Quick Demo Accounts (Password: <code className="text-plum">Evento@123</code>)
          </p>
          <div className="mt-2.5 flex flex-wrap justify-center gap-2">
            {[
              { label: 'Attendee', email: 'user@evento.app' },
              { label: 'Organizer', email: 'organizer@evento.app' },
              { label: 'Admin', email: 'admin@evento.app' },
            ].map((demo) => (
              <button
                key={demo.email}
                type="button"
                onClick={() => fillDemoAccount(demo.email)}
                className="rounded-full border border-lavender-300 bg-offwhite px-3 py-1 text-xs font-medium text-plum-700 transition-colors hover:bg-lavender"
              >
                {demo.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
