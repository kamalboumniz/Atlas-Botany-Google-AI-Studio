import React, { useMemo, useState } from 'react';
import { Loader2, RefreshCw, Send, X } from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';
import { CATALOG } from '../data/catalog';
import { TRANSLATIONS } from '../data/translations';
import type { CatalogProduct, Language } from '../types';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

interface AdvisorDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  onOpenProduct?: (product: CatalogProduct) => void;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function AdvisorDrawer({ open, onClose, lang, onOpenProduct }: AdvisorDrawerProps) {
  const t = TRANSLATIONS[lang];
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string>('');

  // Build lookup of localized and English product names (longest first for clean matching)
  const productMatchers = useMemo(() => {
    const entries: { label: string; product: CatalogProduct }[] = [];
    for (const p of CATALOG) {
      const localName = p.name[lang];
      if (localName && localName.length >= 4) entries.push({ label: localName, product: p });
      if (lang !== 'en' && p.name.en.length >= 4) entries.push({ label: p.name.en, product: p });
    }
    return entries.sort((a, b) => b.label.length - a.label.length);
  }, [lang]);

  const ask = async (prompt: string, isRetry = false) => {
    const clean = prompt.trim();
    if (!clean || loading) return;
    setError(null);
    setLastPrompt(clean);
    if (!isRetry) {
      setMessages((prev) => [...prev, { role: 'user', text: clean }]);
      setInput('');
    }
    setLoading(true);

    try {
      const res = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: clean, lang }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || t.advisor.errorFallback);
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

  const renderLinkedAnswer = (text: string) => {
    if (!onOpenProduct || productMatchers.length === 0) return text;
    const regex = new RegExp(
      `(${productMatchers.map((m) => escapeRegExp(m.label)).join('|')})`,
      'gi'
    );
    const parts = text.split(regex);
    return parts.map((part, idx) => {
      const found = productMatchers.find((m) => m.label.toLowerCase() === part.toLowerCase());
      if (!found) return <React.Fragment key={idx}>{part}</React.Fragment>;
      return (
        <button
          key={idx}
          type="button"
          onClick={() => {
            onClose();
            onOpenProduct(found.product);
          }}
          className="text-[#4F533A] font-medium underline underline-offset-2 hover:text-[#181816] cursor-pointer"
        >
          {part}
        </button>
      );
    });
  };

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      variant="drawer-end"
      maxWidthClass="max-w-md"
      ariaLabelledBy="advisor-drawer-title"
    >
      <div className="flex items-start justify-between gap-4 px-6 py-5 bg-white border-b border-[#E4E0D8]">
        <div>
          <h2 id="advisor-drawer-title" className="font-display text-2xl font-semibold text-[#181816]">
            {t.advisor.title}
          </h2>
          <p className="text-xs text-[#5C5952] mt-1 leading-relaxed">{t.advisor.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="w-9 h-9 flex items-center justify-center border border-[#E4E0D8] hover:bg-[#181816] hover:text-[#FAF9F7] transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-6 py-2.5 bg-[#F2F0EC] border-b border-[#E4E0D8] text-[11px] text-[#5C5952]">
        {t.advisor.privacyNote}
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {messages.length === 0 && (
          <div className="space-y-3 py-4">
            {t.advisor.starterQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => ask(q)}
                className="w-full text-start px-4 py-3 text-xs border border-[#D8D3C8] bg-white text-[#181816] hover:border-[#181816] transition-colors cursor-pointer"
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
                : 'bg-white text-[#181816] border border-[#E4E0D8] me-4'
            }`}
          >
            {m.role === 'assistant' ? renderLinkedAnswer(m.text) : m.text}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#5C5952] px-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>{t.advisor.thinking}</span>
          </div>
        )}

        {error && (
          <div role="alert" className="p-3 text-xs text-[#7B281E] border border-[#E7C6C0] bg-[#FDF4F2] space-y-2">
            <p>{error}</p>
            {lastPrompt && (
              <button
                type="button"
                disabled={loading}
                onClick={() => void ask(lastPrompt, true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#7B281E] bg-white/80 hover:bg-white text-[11px] font-medium cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>{t.common.retry}</span>
              </button>
            )}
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
          aria-label={t.advisor.placeholder}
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
    </AccessibleDialog>
  );
}
