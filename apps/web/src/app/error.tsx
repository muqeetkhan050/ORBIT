'use client'; // Error boundaries must be Client Components.

// Safety net for pages OUTSIDE the dashboard (home, login, register).
// Dashboard pages have their own, more specific one in app/dashboard/error.tsx.

import { useEffect } from 'react';

export default function RootError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">
        <h1 className="heading-display text-3xl">Something broke</h1>
        <p className="mt-2 text-sm text-gray-600">An unexpected error happened. Please try again.</p>
        {error.digest && (
          <p className="mt-3 font-mono text-xs text-gray-500">Error id: {error.digest}</p>
        )}
        <button onClick={() => retry()} className="btn btn-primary mt-6">
          Try again
        </button>
      </div>
    </div>
  );
}
