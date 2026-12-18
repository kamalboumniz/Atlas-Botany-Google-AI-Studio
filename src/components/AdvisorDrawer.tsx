import React, { useState } from 'react';
import { X, Send, Loader2 } from 'lucide-react';
import type { Language } from '../types';
import { TRANSLATIONS } from '../data/translations';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

interface AdvisorDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
}

export function AdvisorDrawer({ open, onClose, lang }: AdvisorDrawerProps) {
  const t = TRANSLATIONS[lang];
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const ask = async (prompt: string) => {
    const clean = prompt.trim();
    if (!clean || loading) return;
    setError(null);
    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: clean, lang }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: data.answer || t.advisor.errorFallback },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.advisor.errorFallback);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#181816]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t.advisor.title}
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md h-full bg-[#FAF9F7] text-[#181816] border-s border-[#E4E0D8] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E4E0D8]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#181816]">
              {t.advisor.title}
            </h2>
            <p className="text-xs text-[#5C5952] mt-1 leading-relaxed">{t.advisor.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close advisor"
            className="w-9 h-9 flex items-center justify-center border border-[#E4E0D8] hover:bg-[#181816] hover:text-[#FAF9F7] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {messages.length === 0 && (
            <div className="space-y-3 py-4">
              {t.advisor.starterQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => ask(q)}
                  className="w-full text-start px-4 py-3 text-xs border border-[#D8D3C8] bg-[#FFFFFF] text-[#181816] hover:border-[#181816] transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`p-4 text-xs leading-relaxed whitespace-pre-line ${
                m.role === 'user'
                  ? 'bg-[#181816] text-[#FAF9F7] ms-8'
                  : 'bg-[#F2F0EC] text-[#181816] border border-[#E4E0D8] me-4'
              }`}
            >
              {m.text}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-[#5C5952] px-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{t.advisor.thinking}</span>
            </div>
          )}

          {error && (
            <div className="p-3 text-xs text-[#8C313E] border border-[#8C313E]/30 bg-[#8C313E]/5">
              {error}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="p-4 border-t border-[#E4E0D8] bg-[#F2F0EC] flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.advisor.placeholder}
            className="flex-1 px-3.5 py-2.5 text-xs bg-[#FAF9F7] border border-[#D8D3C8] text-[#181816] focus:outline-none focus:border-[#181816]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2.5 bg-[#4F533A] text-[#FAF9F7] text-xs font-semibold hover:bg-[#3E422D] transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{t.advisor.send}</span>
          </button>
        </form>
      </aside>
    </div>
  );
}
