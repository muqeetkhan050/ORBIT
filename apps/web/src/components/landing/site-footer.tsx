// The footer on public pages (landing, Privacy, Terms), with the legal links
// Google's app review looks for on the home page.

import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="border-t-2 border-ink">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm sm:px-6">
        <span className="heading-display">Orbit</span>
        <div className="flex items-center gap-5">
          <Link href="/privacy" className="font-bold hover:underline">
            Privacy Policy
          </Link>
          <Link href="/terms" className="font-bold hover:underline">
            Terms of Service
          </Link>
        </div>
      </div>
    </footer>
  );
}
