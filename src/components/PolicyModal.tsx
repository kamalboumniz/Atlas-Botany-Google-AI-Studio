import React from 'react';
import { X } from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';
import { TRANSLATIONS } from '../data/translations';
import type { Language, PolicyId } from '../types';

interface PolicyModalProps {
  policyId: PolicyId | null;
  lang: Language;
  onClose: () => void;
  onSelectPolicy: (id: PolicyId) => void;
}

const POLICY_IDS: PolicyId[] = ['contact', 'privacy', 'shipping', 'returns', 'terms'];

export function PolicyModal({ policyId, lang, onClose, onSelectPolicy }: PolicyModalProps) {
  const t = TRANSLATIONS[lang];
  const policy = policyId ? t.policies[policyId] : null;

  return (
    <AccessibleDialog
      open={Boolean(policyId)}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      ariaLabelledBy="policy-modal-title"
    >
      {policy && policyId && (
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4E0D8]">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#82673C] font-medium">
                {policy.updated}
              </p>
              <h2 id="policy-modal-title" className="font-display text-3xl font-medium text-[#181816] mt-1">
                {policy.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="p-2 text-[#5C584F] hover:text-[#181816] border border-[#E4E0D8] bg-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2 py-4 border-b border-[#ECE8DF]">
            {POLICY_IDS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectPolicy(id)}
                className={`px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                  id === policyId
                    ? 'bg-[#181816] text-[#FAF9F7] border-[#181816]'
                    : 'bg-white text-[#5C584F] border-[#E4E0D8] hover:border-[#181816]'
                }`}
              >
                {t.policies[id].title}
              </button>
            ))}
          </div>

          <div className="py-6 space-y-4 text-sm text-[#4A463E] leading-relaxed">
            {policy.body.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>

          <div className="pt-4 border-t border-[#E4E0D8] flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-[#181816] text-[#FAF9F7] text-xs uppercase tracking-[0.14em] cursor-pointer"
            >
              {t.common.close}
            </button>
          </div>
        </div>
      )}
    </AccessibleDialog>
  );
}
