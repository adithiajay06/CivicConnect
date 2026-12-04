import React, { useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const QUICK_PROMPTS = [
  'How do I report an issue?',
  'What do the issue statuses mean?',
  'Can I track my report without an account?',
];

export function CivicAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Ask me how to file a report, attach map coordinates, or understand CIVICCONNECT resolution stages.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;
    const nextHistory: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setError(null);
    setIsSending(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextHistory }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Assistant could not respond right now.');
      }
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply! }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Civic Assistant.');
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close Civic Assistant' : 'Open Civic Assistant'}
        aria-expanded={open}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#181F1A]/95 backdrop-blur-md border border-[#A8F36B]/45 text-[#F2F5EF] hover:border-[#A8F36B] hover:text-[#A8F36B] shadow-[0_12px_32px_-8px_rgba(0,0,0,0.7)] transition-colors text-sm font-medium"
      >
        <MessageSquare className="w-4 h-4 text-[#A8F36B]" aria-hidden="true" />
        <span className="whitespace-nowrap">Civic Guide</span>
      </button>

      {open && (
        <aside
          aria-label="CIVICCONNECT Civic Assistant"
          className="fixed bottom-20 right-5 z-50 w-[min(380px,calc(100vw-2.5rem))] bg-[#121714] border border-white/[0.14] rounded-xl shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-white/[0.08] bg-[#181F1A] flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#F2F5EF]">
                CIVICCONNECT Guide
              </h2>
              <p className="font-mono text-[11px] text-[#9BA69A]">
                Platform help &amp; reporting workflow
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Dismiss Civic Guide"
              className="p-1.5 rounded text-[#929B91] hover:text-[#F1F3ED]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3 max-h-[320px] overflow-y-auto">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`text-sm leading-relaxed p-3 rounded-md ${
                  msg.role === 'user'
                    ? 'bg-[#202820] text-[#F1F3ED] ml-6 border border-[#A8F36B]/25'
                    : 'bg-[#101310] text-[#D7DCD3] mr-4 border border-white/[0.07]'
                }`}
              >
                {msg.content}
              </div>
            ))}
            {isSending && (
              <div className="p-3 rounded-md bg-[#101310] border border-white/[0.07] mr-4 space-y-2">
                <div className="h-3 w-3/4 rounded civic-skeleton" />
                <div className="h-3 w-1/2 rounded civic-skeleton" />
              </div>
            )}
            {error && (
              <div className="p-2.5 rounded-md bg-rose-950/50 border border-rose-500/30 text-xs text-rose-200">
                {error}
              </div>
            )}
          </div>

          <div className="px-4 pb-2 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="text-[11px] px-2.5 py-1 rounded bg-[#101310] border border-white/[0.09] text-[#929B91] hover:text-[#A8F36B] hover:border-[#A8F36B]/40 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="p-3 border-t border-white/[0.09] flex gap-2">
            <label htmlFor="civic-assistant-input" className="sr-only">
              Ask a question about CIVICCONNECT
            </label>
            <input
              id="civic-assistant-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about reporting, tracking, or statuses..."
              className="flex-1 bg-[#101310] border border-white/[0.12] rounded-md px-3 py-2 text-sm text-[#F1F3ED] placeholder:text-[#929B91] focus:outline-none focus:border-[#A8F36B]"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Send question"
              className="px-3 py-2 rounded-md bg-[#A8F36B] text-[#101310] font-semibold hover:bg-[#b8f785] disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
