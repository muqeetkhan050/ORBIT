'use client'; // Error boundaries must be Client Components: they catch errors in the browser.

// If anything inside a dashboard page crashes while rendering, Next.js shows THIS
// instead of a blank white screen. Because it lives in app/dashboard/, it replaces
// only the page content: the sidebar (from dashboard/layout.tsx) keeps working,
// so the user can still go to another page.

import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useEffect } from 'react';

export default function DashboardError({
  error,
  retry,
}: {
  error: Error & { digest?: string }; // digest: an id Next.js gives server errors, to find them in logs
  retry: () => void; // Next 16 name (older versions called it `reset`): renders the page again
}) {
  useEffect(() => {
    // Shows in the browser console. Later, send it to Sentry here so you hear about it.
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl p-8 pt-24">
      <div className="rounded-2xl border bg-white p-8 shadow-sm">
        <span className="icon-tile h-12 w-12 bg-rose-300">
          <AlertTriangle size={22} />
        </span>
        <h1 className="heading-display mt-5 text-3xl">Something broke</h1>
        {/* No error.message here: it can contain internal details users shouldn't see. */}
        <p className="mt-2 text-sm text-gray-600">
          This page hit an unexpected error. Your data is safe. Try again, or use the sidebar
          to open another page.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-xs text-gray-500">Error id: {error.digest}</p>
        )}
        <button onClick={() => retry()} className="btn btn-primary mt-6">
          <RotateCcw size={15} />
          Try again
        </button>
      </div>
    </div>
  );
}
