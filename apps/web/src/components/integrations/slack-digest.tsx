'use client';

// The Slack page's real content: "Needs your reply" (with an editable draft and a
// Send button: clicking Send IS the user's approval) and a list of recent chats.

import { RefreshCw, Send } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/src/lib/api';

type NeedsReply = {
  with: string;
  with_id: string;
  time: string;
  asked: string;
  urgency: 'high' | 'medium' | 'low';
  suggested_reply: string;
};
type RecentChat = { with: string; last_from_me: boolean; text: string; time: string };
type Summary = { summary: string; needs_reply: NeedsReply[]; recent: RecentChat[]; ai_error: string | null };

export function SlackDigest() {
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback((refresh: boolean) => {
    apiFetch(`/api/v1/integrations/slack/summary${refresh ? '?refresh=true' : ''}`)
      .then(async (res) => {
        if (res.status === 401) throw new Error('Your Slack access expired. Reload this page and connect Slack again.');
        if (!res.ok) throw new Error("Couldn't load your Slack messages. Try Refresh.");
        setData(await res.json());
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  function refresh() {
    setLoading(true);
    setError(null);
    load(true);
  }

  // After sending, remove that card right away (the server forgot its cached copy too).
  function replied(withId: string) {
    setData((prev) => prev && { ...prev, needs_reply: prev.needs_reply.filter((r) => r.with_id !== withId) });
  }

  if (loading && !data) {
    return <p className="rounded-2xl border bg-white p-10 text-center text-sm text-gray-500">Reading your Slack…</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-gray-700">{data?.summary}</p>
        <button
          onClick={refresh}
          disabled={loading}
          className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {data?.ai_error && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">{data.ai_error}</p>
      )}

      {data && (
        <section className="rounded-2xl border bg-white shadow-sm">
          <h2 className="heading-display border-b-2 border-ink px-6 py-4 text-xl">
            Needs your reply ({data.needs_reply.length})
          </h2>
          {data.needs_reply.length === 0 ? (
            <p className="px-6 py-5 text-sm text-gray-500">Nothing is waiting on you.</p>
          ) : (
            <ul className="divide-y">
              {data.needs_reply.map((item) => (
                <ReplyCard key={item.with_id} item={item} onSent={replied} />
              ))}
            </ul>
          )}
        </section>
      )}

      {data && data.recent.length > 0 && (
        <section className="rounded-2xl border bg-white shadow-sm">
          <h2 className="heading-display border-b-2 border-ink px-6 py-4 text-xl">Recent chats</h2>
          <ul className="divide-y">
            {data.recent.map((chat) => (
              <li key={chat.with} className="px-6 py-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{chat.with}</span>
                  <span className="font-mono text-xs text-gray-500">{chat.time}</span>
                </div>
                <p className="mt-1 truncate text-sm text-gray-600">
                  {chat.last_from_me ? 'You: ' : ''}
                  {chat.text}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function ReplyCard({ item, onSent }: { item: NeedsReply; onSent: (withId: string) => void }) {
  const [text, setText] = useState(item.suggested_reply);
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle');

  function send() {
    setStatus('sending');
    apiFetch('/api/v1/integrations/slack/reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: item.with_id, text }),
    })
      .then((res) => {
        if (!res.ok) throw new Error('not sent');
        onSent(item.with_id);
      })
      .catch(() => setStatus('error'));
  }

  return (
    <li className="px-6 py-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-bold">{item.with}</span>
        <span className="font-mono text-xs text-gray-500">
          {item.time} · {item.urgency}
        </span>
      </div>
      <p className="mt-1 text-sm text-gray-600">{item.asked}</p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        className="mt-3 w-full rounded-lg border px-3 py-2 text-sm"
      />
      <div className="mt-2 flex items-center justify-end gap-3">
        {status === 'error' && <span className="text-xs text-red-600">Not sent. Try again.</span>}
        <button
          onClick={send}
          disabled={status === 'sending' || !text.trim()}
          className="btn btn-primary inline-flex items-center gap-2"
        >
          <Send size={14} />
          {status === 'sending' ? 'Sending…' : `Send to ${item.with}`}
        </button>
      </div>
    </li>
  );
}
