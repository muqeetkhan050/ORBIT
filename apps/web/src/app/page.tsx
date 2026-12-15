// The public landing page at "/": what Orbit does, with Log in / Get started in the nav.
// It's a server component with no data, so Next.js builds it once as static HTML (fast).

import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  KeyRound,
  ListChecks,
  Mail,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Unplug,
} from 'lucide-react';
import { NavActions } from '@/src/components/landing/nav-actions';

const STEPS = [
  { title: 'Connect', text: 'Link Gmail, Google Calendar and Slack in a couple of clicks.' },
  { title: 'Understand', text: 'Orbit reads your recent emails, meetings and DMs together, in one place.' },
  { title: 'Prioritize', text: "It picks out what actually needs you today, and says why." },
  { title: 'Act', text: 'Ask the assistant to reply, email or book a meeting. You approve every action.' },
];

const FEATURES = [
  {
    icon: ListChecks,
    color: 'bg-accent',
    title: 'Your day, in one brief',
    text: 'The Today page turns your inbox, calendar and Slack into a short list of priorities and a meeting schedule.',
  },
  {
    icon: MessageSquare,
    color: 'bg-violet-300',
    title: 'Never miss a reply',
    text: 'See which Slack chats are waiting on you, with a suggested reply you can edit and send.',
  },
  {
    icon: Sparkles,
    color: 'bg-sky-300',
    title: 'An assistant that does things',
    text: '"Email Sara the notes" or "book 30 minutes with Ali on Friday": just ask in plain words.',
  },
];

const APPS = [
  { icon: Mail, name: 'Gmail', color: 'bg-sky-300' },
  { icon: CalendarDays, name: 'Google Calendar', color: 'bg-rose-300' },
  { icon: MessageSquare, name: 'Slack', color: 'bg-violet-300' },
];

const TRUST = [
  { icon: ShieldCheck, text: 'Nothing is sent or booked until you click Confirm.' },
  { icon: KeyRound, text: 'Your app connections are stored encrypted.' },
  { icon: Unplug, text: 'Disconnect any app at any time, in one click.' },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="heading-display text-2xl">
            Orbit
          </Link>
          <NavActions />
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Your personal AI workspace</p>
            <h1 className="heading-display mt-4 text-5xl sm:text-6xl">
              Email, calendar and Slack. <span className="bg-accent px-1">One brief.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-gray-700">
              Orbit reads what&apos;s happening across your apps, tells you what needs you today,
              and handles the replies and bookings, always with your OK.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="btn btn-accent">
                Get started free <ArrowRight size={16} />
              </Link>
              <Link href="/login" className="btn btn-plain">
                I have an account
              </Link>
            </div>
          </div>

          <BriefPreview />
        </section>

        {/* Works with */}
        <section className="border-y-2 border-ink bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-4 px-4 py-6 sm:px-6">
            <span className="eyebrow">Works with</span>
            {APPS.map(({ icon: Icon, name, color }) => (
              <span key={name} className="flex items-center gap-2 font-bold">
                <span className={`icon-tile h-8 w-8 ${color}`}>
                  <Icon size={16} />
                </span>
                {name}
              </span>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="eyebrow">How it works</p>
          <h2 className="heading-display mt-3 text-4xl">Four steps, zero tab-hopping</h2>
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <li key={step.title} className="rounded-2xl border bg-white p-6 shadow-sm">
                <span className="font-mono text-sm font-bold text-gray-500">0{i + 1}</span>
                <h3 className="heading-display mt-2 text-xl">{step.title}</h3>
                <p className="mt-2 text-sm text-gray-700">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <p className="eyebrow">What you get</p>
          <h2 className="heading-display mt-3 text-4xl">Less checking, more doing</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, color, title, text }) => (
              <div key={title} className="rounded-2xl border bg-white p-6 shadow-sm">
                <span className={`icon-tile h-11 w-11 ${color}`}>
                  <Icon size={20} />
                </span>
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm text-gray-700">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Trust */}
        <section className="border-y-2 border-ink bg-ink text-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="heading-display text-3xl sm:text-4xl">You stay in control</h2>
            <ul className="mt-8 grid gap-6 md:grid-cols-3">
              {TRUST.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3">
                  <span className="icon-tile h-9 w-9 border-white bg-accent">
                    <Icon size={18} />
                  </span>
                  <span className="pt-1.5 text-sm">{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Final call to action */}
        <section className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6">
          <h2 className="heading-display text-4xl sm:text-5xl">Start your day with a plan</h2>
          <p className="mx-auto mt-4 max-w-md text-gray-700">
            Create an account, connect your apps, and get your first brief in a few minutes.
          </p>
          <Link href="/register" className="btn btn-accent mt-8">
            Get started free <ArrowRight size={16} />
          </Link>
        </section>
      </main>

      <footer className="border-t-2 border-ink">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm sm:px-6">
          <span className="heading-display">Orbit</span>
          <span className="font-mono text-xs text-gray-500">Your AI productivity workspace</span>
        </div>
      </footer>
    </div>
  );
}

/** A fake "Today" card that shows what the product looks like. Example data only. */
function BriefPreview() {
  const priorities = [
    { tag: 'Slack', title: 'Ali is waiting on the Q3 report', urgency: 'high' },
    { tag: 'Email', title: 'Confirm Thursday venue with Sara', urgency: 'medium' },
    { tag: 'Email', title: 'Review the new contract draft', urgency: 'low' },
  ];
  return (
    <div className="rounded-2xl border bg-white shadow-xl" aria-label="Example of the Today brief">
      <div className="flex items-center justify-between border-b-2 border-ink bg-accent px-5 py-3">
        <span className="heading-display">Today</span>
        <span className="font-mono text-xs">3 priorities · 2 meetings</span>
      </div>
      <ul className="divide-y">
        {priorities.map((p) => (
          <li key={p.title} className="flex items-center gap-3 px-5 py-4">
            <CheckCircle2 size={18} className="shrink-0 text-gray-400" />
            <span className="min-w-0 flex-1 truncate text-sm font-bold">{p.title}</span>
            <span className="rounded border-2 border-ink px-1.5 font-mono text-[10px] uppercase">{p.tag}</span>
            <span className="hidden font-mono text-xs text-gray-500 sm:inline">{p.urgency}</span>
          </li>
        ))}
      </ul>
      <div className="border-t-2 border-ink px-5 py-4">
        <p className="eyebrow">Next meeting</p>
        <p className="mt-1 text-sm font-bold">10:30 · Design review with the team</p>
      </div>
    </div>
  );
}
