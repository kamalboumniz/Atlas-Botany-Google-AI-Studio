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
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#DDD4C4]">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#8B6B3E] font-medium">
                {policy.updated}
              </p>
              <h2 id="policy-modal-title" className="font-display text-3xl font-medium text-[#1B1916] mt-1">
                {policy.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="p-2 text-[#575148] hover:text-[#1B1916] border border-[#DDD4C4] bg-[#FBF9F4] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2 py-4 border-b border-[#E8E1D3]">
            {POLICY_IDS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectPolicy(id)}
                className={`px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                  id === policyId
                    ? 'bg-[#1B1916] text-[#FBF9F4] border-[#1B1916]'
                    : 'bg-[#FBF9F4] text-[#575148] border-[#DDD4C4] hover:border-[#3D4632]'
                }`}
              >
                {t.policies[id].title}
              </button>
            ))}
          </div>

          <div className="py-6 space-y-4 text-sm text-[#575148] leading-relaxed">
            {policy.body.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>

          <div className="pt-4 border-t border-[#DDD4C4] flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-[#1B1916] hover:bg-[#3D4632] text-[#FBF9F4] text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer"
            >
              {t.common.close}
            </button>
          </div>
        </div>
      )}
    </AccessibleDialog>
  );
}
