'use client';

// All the assistant chat logic in one place, shared by the floating widget and the
// full Assistant page, so both behave the same: saved history, sending, Confirm/Cancel.

import { useCallback, useRef, useState } from 'react';
import { apiFetch } from '@/src/lib/api';

export type ChatMessage = {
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

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const busy = useRef(false); // true while a message or a Confirm is in flight

  // The saved conversation from the server, so a page reload doesn't lose it.
  const loadHistory = useCallback(() => {
    apiFetch('/api/v1/agent/history')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        // Don't overwrite the screen while a reply is on its way.
        if (data && !busy.current) setMessages(data.messages ?? []);
      })
      .catch(() => {}) // no history is fine: the chat still works
      .finally(() => setHistoryLoaded(true));
  }, []);

  function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;

    setMessages((prev) => [...prev, { role: 'user', content }]);
    setLoading(true);
    busy.current = true;

    apiFetch('/api/v1/agent/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: content }),
    })
      .then((res) => res.json())
      .then((data) => {
        // A 429 (too many messages) has no "message", only FastAPI's "detail".
        const reply: ChatMessage =
          data.detail && !data.message
            ? { role: 'assistant', content: String(data.detail) }
            : { role: 'assistant', content: data.message, action: data.action, params: data.params };
        setMessages((prev) => [...prev, reply]);
      })
      .catch(() => {
        setMessages((prev) => [...prev, { role: 'assistant', content: NETWORK_ERROR }]);
      })
      .finally(() => {
        busy.current = false;
        setLoading(false);
      });
  }

  function respond(index: number, approved: boolean) {
    // Hide the buttons immediately so the action can't be submitted twice
    // while the request is in flight (it can take a while).
    setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, pending: true } : m)));
    busy.current = true;
    const settle = (m: ChatMessage): ChatMessage => ({ ...m, pending: false, confirmed: approved, cancelled: !approved });

    apiFetch('/api/v1/agent/confirm', {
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
          return;
        }
        const data = await res.json();
        setMessages((prev) => [
          ...prev.map((m, i) => (i === index ? settle(m) : m)),
          { role: 'assistant', content: data.message },
        ]);
      })
      .catch(() => {
        // Don't bring the buttons back: the action may already have happened.
        setMessages((prev) => [
          ...prev.map((m, i) => (i === index ? settle(m) : m)),
          { role: 'assistant', content: NETWORK_ERROR },
        ]);
      })
      .finally(() => {
        busy.current = false;
      });
  }

  // "New chat": the server forgets the conversation, then the screen clears.
  function clear() {
    return apiFetch('/api/v1/agent/history', { method: 'DELETE' }).then((res) => {
      if (res.ok) setMessages([]);
    });
  }

  return { messages, loading, historyLoaded, loadHistory, send, respond, clear };
}
