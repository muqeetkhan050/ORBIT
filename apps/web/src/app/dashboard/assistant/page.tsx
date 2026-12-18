'use client';

// The full-size Assistant: the same chat as the floating widget (same saved history),
// with room to read long answers, suggestion buttons to start, and a "New chat" button.

import { useEffect, useState } from 'react';
import { RotateCcw, Send } from 'lucide-react';
import { ChatThread } from '@/src/components/assistant/chat-thread';
import { PageHeader } from '@/src/components/layout/page-header';
import { useChat } from '@/src/lib/use-chat';

const SUGGESTIONS = [
  "What's on my calendar this week?",
  'Summarize my unread emails',
  "Who's waiting on me in Slack?",
  'Book 30 minutes tomorrow at 10am called Focus time',
];

export default function AssistantPage() {
  const [input, setInput] = useState('');
  const { messages, loading, historyLoaded, loadHistory, send, respond, clear } = useChat();

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  function submit(text: string) {
    send(text);
    setInput('');
  }

  function newChat() {
    if (window.confirm('Start a new chat? This clears the current conversation.')) clear();
  }

  return (
    <div className="flex h-screen flex-col">
      <PageHeader
        title="AI Assistant"
        subtitle="Ask about your email, calendar and Slack. Nothing is sent until you confirm."
        actions={
          messages.length > 0 && (
            <button onClick={newChat} disabled={loading} className="btn btn-plain">
              <RotateCcw size={14} />
              New chat
            </button>
          )
        }
      />

      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col p-4 sm:p-8">
        <div className="flex min-h-0 flex-1 flex-col rounded-2xl border bg-white shadow-sm">
          <ChatThread
            messages={messages}
            loading={loading}
            onRespond={respond}
            empty={
              historyLoaded ? (
                <div className="py-10 text-center">
                  <p className="heading-display text-2xl">What can I do for you?</p>
                  <div className="mx-auto mt-6 grid max-w-xl gap-2 sm:grid-cols-2">
                    {SUGGESTIONS.map((text) => (
                      <button
                        key={text}
                        onClick={() => submit(text)}
                        className="rounded-lg border-2 border-ink bg-paper px-3 py-2 text-left text-sm hover:bg-accent"
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-center text-sm text-gray-500">Loading your chat…</p>
              )
            }
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(input);
            }}
            className="flex gap-2 border-t-2 border-ink p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask AURA..."
              className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-400"
            />
            <button type="submit" disabled={loading || !input.trim()} className="btn btn-primary">
              <Send size={14} />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
