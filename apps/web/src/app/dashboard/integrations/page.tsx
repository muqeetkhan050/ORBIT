'use client';

import { CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/src/components/layout/page-header';
import {
  INTEGRATIONS,
  disconnect,
  fetchIntegrationStatus,
  startConnect,
  type Integration,
} from '@/src/lib/integrations';

// true = connected, false = not connected, null = still checking
type Statuses = Record<string, boolean | null>;

export default function IntegrationsPage() {
  const [statuses, setStatuses] = useState<Statuses>({});
  const [notice, setNotice] = useState<string | null>(null);

  // Ask the backend whether each supported integration is connected (all in parallel).
  useEffect(() => {
    for (const item of INTEGRATIONS) {
      if (!item.apiPath) continue;
      fetchIntegrationStatus(item)
        .then((s) => setStatuses((prev) => ({ ...prev, [item.id]: s.connected })))
        .catch(() => setStatuses((prev) => ({ ...prev, [item.id]: false })));
    }
  }, []);

  function connect(item: Integration) {
    startConnect(item).catch((err: Error) =>
      setNotice(item.apiPath ? `Couldn't start connecting ${item.name}. Try again.` : err.message),
    );
  }

  function disconnectApp(item: Integration) {
    disconnect(item)
      .then(() => setStatuses((prev) => ({ ...prev, [item.id]: false })))
      .catch((err: Error) => setNotice(err.message));
  }

  return (
    <div className="min-h-screen">
      <PageHeader title="Integrations" subtitle="Connect the apps Orbit can read and act in." />

      <div className="mx-auto max-w-3xl space-y-4 p-8">
        {notice && (
          <div className="flex items-center justify-between rounded-xl border bg-white px-4 py-3 text-sm text-gray-700">
            {notice}
            <button onClick={() => setNotice(null)} className="font-medium underline">
              OK
            </button>
          </div>
        )}

        <div className="divide-y rounded-2xl border bg-white shadow-sm">
          {INTEGRATIONS.map((item) => (
            <IntegrationRow
              key={item.id}
              item={item}
              // Unsupported ones are simply "not connected"; supported ones start as "checking".
              status={item.apiPath ? (statuses[item.id] ?? null) : false}
              onConnect={() => connect(item)}
              onDisconnect={() => disconnectApp(item)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function IntegrationRow({
  item,
  status,
  onConnect,
  onDisconnect,
}: {
  item: Integration;
  status: boolean | null;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  const Icon = item.icon;
  return (
    <div className="flex items-center gap-4 px-6 py-5">
      <div className={`icon-tile h-11 w-11 ${item.color}`}>
        <Icon size={20} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-base font-bold">{item.name}</p>
        <p className="mt-0.5 text-sm text-gray-600">{item.description}</p>
      </div>

      {status === null ? (
        <span className="shrink-0 font-mono text-xs text-gray-500">Checking…</span>
      ) : status ? (
        <div className="flex shrink-0 items-center gap-3">
          <button onClick={onDisconnect} className="text-xs font-medium text-gray-500 underline hover:text-gray-800">
            Disconnect
          </button>
          <span className="flex items-center gap-1.5 rounded-md border-2 border-ink bg-lime-300 px-3 py-1 text-sm font-bold">
            <CheckCircle2 size={15} />
            Connected
          </span>
        </div>
      ) : (
        <button onClick={onConnect} className="btn btn-primary shrink-0">
          Connect
        </button>
      )}
    </div>
  );
}
