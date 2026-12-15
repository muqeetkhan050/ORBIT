'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { MessageCircle, X } from 'lucide-react';
import { apiFetch } from '@/src/lib/api';


type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  action?: string | null;
  params?: Record<string, unknown>; // the tool's arguments (e.g. to/subject/body); only stored, never read
  confirmed?: boolean;
  cancelled?: boolean;
  pending?: boolean;
};

const NETWORK_ERROR =
  "Couldn't reach the assistant. If you just confirmed an email, check your Sent folder before trying again.";

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  function sendMessage() {
    if (!input.trim()) return;

    const userMessage: ChatMessage = { role: 'user', content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    apiFetch(`/api/v1/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: userMessage.content }),
    })
      .then((res) => res.json())
      .then((data) => {
        // A 429 (too many messages) has no "message", only FastAPI's "detail".
        if (data.detail && !data.message) {
          setMessages((prev) => [...prev, { role: 'assistant', content: String(data.detail) }]);
          return;
        }
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: data.message,
            action: data.action,
            params: data.params,
          },
        ]);
      })
      .catch(() => {
        setMessages((prev) => [...prev, { role: 'assistant', content: NETWORK_ERROR }]);
      })
      .finally(() => setLoading(false));
  }

  function respondToAction(index: number, approved: boolean) {
    // Hide the buttons immediately so the action can't be submitted twice
    // while the request is in flight (it can take a while).
    setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, pending: true } : m)));

    apiFetch(`/api/v1/agent/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approved }),
    })
      .then(async (res) => {
        if (res.status === 429) {
          // Rate limited: nothing was done, so bring the buttons back.
          const { detail } = await res.json();
          setMessages((prev) => [
            ...prev.map((m, i) => (i === index ? { ...m, pending: false } : m)),
            { role: 'assistant', content: String(detail) },
          ]);
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        setMessages((prev) => [
          ...prev.map((m, i) =>
            i === index
              ? { ...m, pending: false, confirmed: approved, cancelled: !approved }
              : m,
          ),
          { role: 'assistant', content: data.message },
        ]);
      })
      .catch(() => {
        // Don't bring the buttons back: the action may already have happened.
        setMessages((prev) => [
          ...prev.map((m, i) => (i === index ? { ...m, pending: false, confirmed: approved, cancelled: !approved } : m)),
          { role: 'assistant', content: NETWORK_ERROR },
        ]);
      });
  }

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-6 z-50 flex h-[500px] w-96 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b-2 border-ink bg-accent px-4 py-3">
            <span className="heading-display text-base">Assistant</span>
            <button onClick={() => setOpen(false)} className="text-neutral-400 hover:text-neutral-600">
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 && (
              <p className="text-xs text-neutral-400">
                Try: &quot;add a meeting tomorrow at 9am called Team Standup&quot;
              </p>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
              >
                <div
                  className={
                    message.role === 'user'
                      ? 'max-w-[80%] rounded-2xl bg-black px-3 py-2 text-sm text-white'
                      : 'max-w-[80%] rounded-2xl bg-neutral-50 px-3 py-2 text-sm text-neutral-800'
                  }
                >
                  {message.role === 'assistant' ? (
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  ) : (
                    message.content
                  )}

                  {message.action && !message.confirmed && !message.cancelled && !message.pending && (
                    <div className="mt-2 flex gap-2">
                      <button
                        onClick={() => respondToAction(index, true)}
                        className="rounded-lg bg-black px-2.5 py-1 text-xs font-medium text-white hover:bg-gray-800"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => respondToAction(index, false)}
                        className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {message.pending && (
                    <p className="mt-1 text-xs italic text-neutral-400">Working on it…</p>
                  )}

                  {message.confirmed && (
                    <p className="mt-1 text-xs italic text-neutral-400">Confirmed</p>
                  )}

                  {message.cancelled && (
                    <p className="mt-1 text-xs italic text-neutral-400">Cancelled</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-2 border-t border-neutral-100 p-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Ask AURA..."
              className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-400"
            />
            <button
              onClick={sendMessage}
              disabled={loading}
              className="btn btn-primary px-3"
            >
              {loading ? '...' : 'Send'}
            </button>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen((prev) => !prev)}
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full border-2 border-ink bg-accent text-ink shadow-lg transition hover:-translate-x-px hover:-translate-y-px active:translate-x-1 active:translate-y-1 active:shadow-none"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>
    </>
  );
}
