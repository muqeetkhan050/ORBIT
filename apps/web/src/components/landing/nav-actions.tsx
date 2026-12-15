'use client';

// The right side of the landing page's nav. Visitors see Log in / Get started;
// someone who is already logged in sees a single "Open dashboard" button instead.

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { createClient } from '@/src/lib/supabase/client';

export function NavActions() {
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    // getSession reads the login saved in this browser: no network call.
    createClient()
      .auth.getSession()
      .then(({ data }) => setLoggedIn(!!data.session));
  }, []);

  if (loggedIn) {
    return (
      <Link href="/dashboard" className="btn btn-primary">
        Open dashboard
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <Link href="/login" className="btn btn-plain">
        Log in
      </Link>
      <Link href="/register" className="btn btn-primary hidden sm:inline-flex">
        Get started
      </Link>
    </div>
  );
}
