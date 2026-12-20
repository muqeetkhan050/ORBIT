// The shared frame for the Privacy Policy and Terms pages: site nav, a title, and
// readable text styles for the h2/p/ul inside (so each page is just its content).

import Link from 'next/link';
import { LEGAL_UPDATED } from '@/src/lib/site';
import { SiteFooter } from './site-footer';

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b-2 border-ink bg-paper">
        <nav className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="heading-display text-2xl">
            Orbit
          </Link>
          <Link href="/" className="text-sm font-bold underline">
            Back to home
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="heading-display text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-3 font-mono text-xs text-gray-500">Last updated: {LEGAL_UPDATED}</p>

        <div className="mt-10 space-y-4 text-[15px] leading-relaxed text-gray-800 [&_a]:font-bold [&_a]:underline [&_h2]:heading-display [&_h2]:pt-6 [&_h2]:text-2xl [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_strong]:text-ink [&_ul]:space-y-2">
          {children}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
