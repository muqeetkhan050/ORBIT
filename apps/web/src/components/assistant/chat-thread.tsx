'use client';

// The list of chat bubbles, with Confirm/Cancel on actions. Used by the widget and the page.

import { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import type { ChatMessage } from '@/src/lib/use-chat';

type Props = {
  messages: ChatMessage[];
  loading: boolean;
  onRespond: (index: number, approved: boolean) => void;
  empty: React.ReactNode; // shown when there are no messages yet
};

export function ChatThread({ messages, loading, onRespond, empty }: Props) {
  const bottom = useRef<HTMLDivElement>(null);

  // Keep the newest message in view.
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [messages, loading]);

  return (
    <div className="flex-1 space-y-3 overflow-y-auto p-4">
      {messages.length === 0 && empty}

      {messages.map((message, index) => (
        <div key={index} className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
          <div
            className={
              message.role === 'user'
                ? 'max-w-[85%] rounded-2xl bg-black px-3 py-2 text-sm text-white'
                : 'max-w-[85%] rounded-2xl bg-neutral-50 px-3 py-2 text-sm text-neutral-800'
            }
          >
            {message.role === 'assistant' ? <ReactMarkdown>{message.content}</ReactMarkdown> : message.content}

            {message.action && !message.confirmed && !message.cancelled && !message.pending && (
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => onRespond(index, true)}
                  className="rounded-lg bg-black px-2.5 py-1 text-xs font-medium text-white hover:bg-gray-800"
                >
                  Confirm
                </button>
                <button
                  onClick={() => onRespond(index, false)}
                  className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
                >
                  Cancel
                </button>
              </div>
            )}

            {message.pending && <p className="mt-1 text-xs italic text-neutral-400">Working on it…</p>}
            {message.confirmed && <p className="mt-1 text-xs italic text-neutral-400">Confirmed</p>}
            {message.cancelled && <p className="mt-1 text-xs italic text-neutral-400">Cancelled</p>}
          </div>
        </div>
      ))}

      {loading && (
        <div className="flex justify-start">
          <p className="rounded-2xl bg-neutral-50 px-3 py-2 text-sm italic text-neutral-500">Thinking…</p>
        </div>
      )}
      <div ref={bottom} />
    </div>
  );
}
