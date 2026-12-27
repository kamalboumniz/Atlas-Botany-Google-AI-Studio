import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';
import { buildAtlasBotanyJsonLd } from '../utils/seoSchema';
import { TRANSLATIONS } from '../data/translations';
import type { Language } from '../types';

interface SchemaDirectoryModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
}

const DISCOVERY_ENDPOINTS = [
  { label: 'LLMs Summary', path: '/llms.txt', type: 'text/plain' },
  { label: 'Botanical Index', path: '/llms-full.txt', type: 'text/plain' },
  { label: 'Catalog API', path: '/api/catalog.json', type: 'application/json' },
  { label: 'Schema.org @graph', path: '/api/schema.json', type: 'application/json' },
  { label: 'FAQ & Store Info', path: '/api/geo', type: 'application/json' },
  { label: 'OpenAPI 3.1 Spec', path: '/openapi.json', type: 'application/json' },
  { label: 'AI Plugin Manifest', path: '/.well-known/ai-plugin.json', type: 'application/json' },
  { label: 'Multilingual Sitemap', path: '/sitemap.xml', type: 'application/xml' },
  { label: 'Crawler Policy', path: '/robots.txt', type: 'text/plain' },
];

export function SchemaDirectoryModal({ open, onClose, lang }: SchemaDirectoryModalProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const t = TRANSLATIONS[lang];

  const schemaString = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://atlasbotany.com';
    return JSON.stringify(buildAtlasBotanyJsonLd(lang, origin), null, 2);
  }, [lang]);

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      ariaLabelledBy="schema-directory-title"
    >
      <div className="flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#BAC6B0] bg-[#FDFCF9]">
          <div>
            <h2 id="schema-directory-title" className="font-display text-2xl font-semibold text-[#181D15]">
              {t.footer.aiDirectoryTitle}
            </h2>
            <p className="text-xs text-[#485042] mt-0.5">{t.footer.aiDirectoryHint}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="w-9 h-9 flex items-center justify-center border border-[#BAC6B0] text-[#485042] hover:bg-[#2A3423] hover:text-[#FDFCF9] hover:border-[#2A3423] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="divide-y divide-[#BAC6B0] border-y border-[#BAC6B0]">
            {DISCOVERY_ENDPOINTS.map((ep) => {
              const fullUrl =
                typeof window !== 'undefined'
                  ? `${window.location.origin}${ep.path}`
                  : `https://atlasbotany.com${ep.path}`;
              return (
                <div key={ep.path} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3 min-w-0">
                    <span className="font-medium text-[#181D15]">{ep.label}</span>
                    <span className="font-mono text-[#485042] truncate">
                      <bdi dir="ltr">{ep.path}</bdi>
                    </span>
                    <span className="font-mono text-[11px] text-[#5D6656]">{ep.type}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(ep.path, fullUrl)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#FDFCF9] border border-[#BAC6B0] hover:border-[#2A3423] text-[#181D15] transition-colors cursor-pointer"
                    >
                      {copiedId === ep.path ? <Check className="w-3 h-3 text-[#2A3423]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === ep.path ? t.common.copied : t.common.copy}</span>
                    </button>
                    <a
                      href={ep.path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#2A3423] hover:bg-[#181D15] text-[#FDFCF9] transition-colors"
                    >
                      <span>{t.common.open}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <div className="flex items-center justify-between gap-3 mb-2">
              <h3 className="text-xs font-semibold text-[#181D15]">
                {t.footer.jsonLdHeading} ({lang.toUpperCase()})
              </h3>
              <button
                type="button"
                onClick={() => handleCopy('jsonld', schemaString)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-[#FDFCF9] border border-[#2A3423] text-[#181D15] hover:bg-[#2A3423] hover:text-[#FDFCF9] transition-colors cursor-pointer"
              >
                {copiedId === 'jsonld' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'jsonld' ? t.common.copied : t.footer.copyJsonLd}</span>
              </button>
            </div>
            <pre className="p-4 bg-[#171C14] text-[#E6ECE0] font-mono text-[11px] leading-relaxed overflow-auto max-h-80 text-start" dir="ltr">
              {schemaString}
            </pre>
          </div>
        </div>
      </div>
    </AccessibleDialog>
  );
}
