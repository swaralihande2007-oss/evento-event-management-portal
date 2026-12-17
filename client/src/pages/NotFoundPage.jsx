import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="page-enter mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-lavender text-plum">
        <Compass className="h-8 w-8" />
      </div>
      <h1 className="mt-5 font-display text-3xl font-extrabold text-plum">Page not found</h1>
      <p className="mt-2 text-sm text-plum-500">
        The page you&apos;re looking for may have moved or no longer exists.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn-dark">
          Back Home
        </Link>
        <Link to="/explore" className="btn-secondary">
          Explore Events
        </Link>
      </div>
    </div>
  );
}
