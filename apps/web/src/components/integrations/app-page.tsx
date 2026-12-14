'use client';

// One page layout shared by every connected app (Slack, Notion, Outlook, Jira, GitHub).
// Each route file just renders <AppPage id="slack" />, so all app pages look the same
// and get real connection status for free. When an app gets real content (e.g. the
// Slack summary), its route can render that content instead of / below this.

import { CheckCircle2, Clock } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { PageHeader } from '@/src/components/layout/page-header';
import {
  disconnect,
  fetchIntegrationStatus,
  findIntegration,
  startConnect,
  type IntegrationStatus,
} from '@/src/lib/integrations';

export function AppPage({ id, children }: { id: string; children?: ReactNode }) {
  const item = findIntegration(id);
  const Icon = item.icon;
  // null = still checking with the backend
  const [status, setStatus] = useState<IntegrationStatus | null>(item.apiPath ? null : { connected: false });
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!item.apiPath) return;
    fetchIntegrationStatus(item)
      .then(setStatus)
      .catch(() => setStatus({ connected: false }));
  }, [item]);

  function connect() {
    startConnect(item).catch((err: Error) =>
      setNotice(item.apiPath ? `Couldn't start connecting ${item.name}. Try again.` : err.message),
    );
  }

  function disconnectApp() {
    disconnect(item)
      .then(() => setStatus({ connected: false }))
      .catch((err: Error) => setNotice(err.message));
  }

  return (
    <div className="min-h-screen">
      <PageHeader title={item.name} subtitle={item.description} />

      <div className="mx-auto max-w-3xl space-y-6 p-8">
        {notice && (
          <div className="flex items-center justify-between rounded-xl border bg-white px-4 py-3 text-sm text-gray-700">
            {notice}
            <button onClick={() => setNotice(null)} className="font-medium underline">
              OK
            </button>
          </div>
        )}

        {/* Connection card */}
        <section className="flex items-center gap-5 rounded-2xl border bg-white p-6 shadow-sm">
          <div className={`icon-tile h-14 w-14 ${item.color}`}>
            <Icon size={26} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="eyebrow">Connection</p>
            {status === null ? (
              <p className="mt-1 font-mono text-sm text-gray-500">Checking…</p>
            ) : status.connected ? (
              <p className="mt-1 text-base font-bold">
                Connected{status.workspace ? ` to ${status.workspace}` : ''}
              </p>
            ) : (
              <p className="mt-1 text-base font-bold">
                {item.apiPath ? 'Not connected yet' : 'Coming soon'}
              </p>
            )}
          </div>

          {status?.connected ? (
            <div className="flex shrink-0 items-center gap-3">
              <button onClick={disconnectApp} className="text-xs font-medium text-gray-500 underline hover:text-gray-800">
                Disconnect
              </button>
              <span className="flex items-center gap-1.5 rounded-md border-2 border-ink bg-lime-300 px-3 py-1 text-sm font-bold">
                <CheckCircle2 size={15} />
                Connected
              </span>
            </div>
          ) : (
            status !== null && (
              <button onClick={connect} className="btn btn-primary shrink-0">
                Connect
              </button>
            )
          )}
        </section>

        {/* Connected + real content (e.g. the Slack summary): show it. Otherwise the preview list. */}
        {status?.connected && children ? children : item.features && (
          <section className="rounded-2xl border bg-white shadow-sm">
            <div className="flex items-center justify-between border-b-2 border-ink px-6 py-4">
              <h2 className="heading-display text-xl">What you&apos;ll see here</h2>
              <span className="flex items-center gap-1.5 font-mono text-xs text-gray-600">
                <Clock size={13} />
                In progress
              </span>
            </div>
            <ol className="divide-y">
              {item.features.map((feature, i) => (
                <li key={feature} className="flex items-center gap-4 px-6 py-4">
                  {/* 1 -> "01", like a numbered list */}
                  <span className="font-mono text-lg font-bold text-gray-500">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="text-sm font-semibold">{feature}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
}
