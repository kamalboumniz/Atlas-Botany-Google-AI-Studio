import React, { useMemo, useState } from 'react';
import { X, Copy, Check, ExternalLink } from 'lucide-react';
import type { Language } from '../types';
import { buildAtlasBotanyJsonLd } from '../utils/seoSchema';
import { TRANSLATIONS } from '../data/translations';

interface SchemaDirectoryModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
}

const DISCOVERY_ENDPOINTS = [
  { label: 'LLMs Summary', path: '/llms.txt', type: 'text/plain' },
  { label: 'Complete Botanical Index', path: '/llms-full.txt', type: 'text/plain' },
  { label: 'Product Catalog API', path: '/api/catalog.json', type: 'application/json' },
  { label: 'Live Schema.org @graph', path: '/api/schema.json', type: 'application/json' },
  { label: 'GEO Provenance & FAQ', path: '/api/geo', type: 'application/json' },
  { label: 'OpenAPI 3.1 Spec', path: '/openapi.json', type: 'application/json' },
  { label: 'AI Plugin Manifest', path: '/.well-known/ai-plugin.json', type: 'application/json' },
  { label: 'Multilingual Sitemap', path: '/sitemap.xml', type: 'application/xml' },
  { label: 'Crawler Policy', path: '/robots.txt', type: 'text/plain' },
];

export function SchemaDirectoryModal({ open, onClose, lang }: SchemaDirectoryModalProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const schemaString = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://atlasbotany.com';
    return JSON.stringify(buildAtlasBotanyJsonLd(lang, origin), null, 2);
  }, [lang]);

  if (!open) return null;

  const t = TRANSLATIONS[lang];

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181816]/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.footer.aiDirectoryTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] bg-[#FAF9F7] text-[#181816] border border-[#E4E0D8] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E4E0D8]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#181816]">
              {t.footer.aiDirectoryTitle}
            </h2>
            <p className="text-xs text-[#5C5952] mt-0.5">{t.footer.aiDirectoryHint}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close directory"
            className="w-9 h-9 flex items-center justify-center border border-[#E4E0D8] hover:bg-[#181816] hover:text-[#FAF9F7] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Discovery Endpoints Table */}
          <div className="divide-y divide-[#E4E0D8] border-y border-[#E4E0D8]">
            {DISCOVERY_ENDPOINTS.map((ep) => {
              const fullUrl =
                typeof window !== 'undefined'
                  ? `${window.location.origin}${ep.path}`
                  : `https://atlasbotany.com${ep.path}`;
              return (
                <div
                  key={ep.path}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-3 min-w-0">
                    <span className="font-medium text-[#181816]">{ep.label}</span>
                    <span className="font-mono text-[#5C5952] truncate">{ep.path}</span>
                    <span className="font-mono text-[11px] text-[#8C887E]">{ep.type}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(ep.path, fullUrl)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#D8D3C8] hover:border-[#181816] text-[#181816] cursor-pointer"
                    >
                      {copiedId === ep.path ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === ep.path ? 'Copied' : 'Copy'}</span>
                    </button>
                    <a
                      href={ep.path}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#181816] text-[#FAF9F7] hover:bg-[#33322E]"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live JSON-LD Preview */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-[#181816]">
                Active Schema.org JSON-LD @graph ({lang.toUpperCase()} · 24 Products + LocalBusiness + FAQPage)
              </h3>
              <button
                type="button"
                onClick={() => handleCopy('jsonld', schemaString)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#181816] text-[#181816] hover:bg-[#181816] hover:text-[#FAF9F7] transition-colors cursor-pointer"
              >
                {copiedId === 'jsonld' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'jsonld' ? 'Copied JSON-LD' : 'Copy JSON-LD'}</span>
              </button>
            </div>
            <pre className="p-4 bg-[#181816] text-[#ECE8DF] font-mono text-[11px] leading-relaxed overflow-auto max-h-80">
              {schemaString}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
