import React, { useMemo, useState } from 'react';
import { Loader2, Send, X } from 'lucide-react';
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
          className="text-[#3D4632] font-medium underline underline-offset-2 hover:text-[#1B1916] cursor-pointer"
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
      <div className="flex items-start justify-between gap-4 px-6 py-5 bg-[#FBF9F4] border-b border-[#DDD4C4]">
        <div>
          <h2 id="advisor-drawer-title" className="font-display text-2xl font-semibold text-[#1B1916]">
            {t.advisor.title}
          </h2>
          <p className="text-xs text-[#575148] mt-1 leading-relaxed">{t.advisor.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="w-9 h-9 flex items-center justify-center border border-[#DDD4C4] text-[#575148] hover:bg-[#1B1916] hover:text-[#FBF9F4] transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-6 py-2.5 bg-[#E9E2D4] border-b border-[#DDD4C4] text-[11px] text-[#575148]">
        {t.advisor.privacyNote}
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {messages.length === 0 && (
          <div className="space-y-2.5 py-3">
            {t.advisor.starterQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => ask(q)}
                className="w-full text-start px-4 py-3 text-xs border border-[#D4CBB9] bg-[#FBF9F4] text-[#1B1916] hover:border-[#3D4632] hover:bg-[#F3EEE4]/70 transition-colors cursor-pointer"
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
                ? 'bg-[#1B1916] text-[#FBF9F4] ms-8'
                : 'bg-[#FBF9F4] text-[#1B1916] border border-[#DDD4C4] me-4'
            }`}
          >
            {m.role === 'assistant' ? renderLinkedAnswer(m.text) : m.text}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#575148] px-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#3D4632]" />
            <span>{t.advisor.thinking}</span>
          </div>
        )}

        {error && (
          <div role="alert" className="p-3 text-xs text-[#7B281E] border border-[#E7C6C0] bg-[#FDF4F2]">
            {error}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="p-4 border-t border-[#DDD4C4] bg-[#E9E2D4] flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.advisor.placeholder}
          aria-label={t.advisor.placeholder}
          className="flex-1 px-3.5 py-2.5 text-xs bg-[#FBF9F4] border border-[#D4CBB9] text-[#1B1916] focus:outline-none focus:border-[#3D4632] transition-colors"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-4 py-2.5 bg-[#3D4632] text-[#FBF9F4] text-xs font-semibold hover:bg-[#2F3726] transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{t.advisor.send}</span>
        </button>
      </form>
    </AccessibleDialog>
  );
}
