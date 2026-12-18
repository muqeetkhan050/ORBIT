'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Maximize2, MessageCircle, X } from 'lucide-react';
import { useChat } from '@/src/lib/use-chat';
import { ChatThread } from './chat-thread';

export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const { messages, loading, loadHistory, send, respond } = useChat();

  // Load the saved chat each time the widget opens (it may have changed on the Assistant page).
  useEffect(() => {
    if (open) loadHistory();
  }, [open, loadHistory]);

  // The Assistant page is the same chat, full size: no need for the bubble there.
  if (pathname === '/dashboard/assistant') return null;

  function submit() {
    send(input);
    setInput('');
  }

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-4 z-50 flex h-[500px] w-[calc(100vw-2rem)] max-w-96 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl sm:right-6">
          <div className="flex items-center justify-between border-b-2 border-ink bg-accent px-4 py-3">
            <span className="heading-display text-base">Assistant</span>
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard/assistant"
                onClick={() => setOpen(false)}
                title="Open full page"
                className="text-neutral-500 hover:text-neutral-800"
              >
                <Maximize2 size={16} />
              </Link>
              <button onClick={() => setOpen(false)} title="Close" className="text-neutral-500 hover:text-neutral-800">
                <X size={18} />
              </button>
            </div>
          </div>

          <ChatThread
            messages={messages}
            loading={loading}
            onRespond={respond}
            empty={
              <p className="text-xs text-neutral-400">
                Try: &quot;add a meeting tomorrow at 9am called Team Standup&quot;
              </p>
            }
          />

          <div className="flex gap-2 border-t border-neutral-100 p-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder="Ask AURA..."
              className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-400"
            />
            <button onClick={submit} disabled={loading} className="btn btn-primary px-3">
              {loading ? '...' : 'Send'}
            </button>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen((prev) => !prev)}
        title="Assistant"
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full border-2 border-ink bg-accent text-ink shadow-lg transition hover:-translate-x-px hover:-translate-y-px active:translate-x-1 active:translate-y-1 active:shadow-none"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>
    </>
  );
}
