import React, { useState } from 'react';
import { DEDICATED_LABELED_PHOTO_IDS, MEDIA_ASSETS } from '../data/assets';
import type { Language, OilProduct } from '../types';

export function AtlasEmblem({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M24 30C24 21 24 12 24 5" />
      <path d="M24 28C18.5 22 18 12.5 24 5C30 12.5 29.5 22 24 28Z" />
      <path d="M24 29C15.5 26 11 19 11.5 11.5C17.5 13.5 21.5 20 24 29Z" />
      <path d="M24 29C32.5 26 37 19 36.5 11.5C30.5 13.5 26.5 20 24 29Z" />
      <path d="M24 30C15 30 7.5 26.5 4.5 21C11 20 18.5 24 24 30Z" />
      <path d="M24 30C33 30 40.5 26.5 43.5 21C37 20 29.5 24 24 30Z" />
      <path d="M18 32.5H30" />
    </svg>
  );
}

/** Realistic transparent oil colors (top highlight -> body -> deep refraction base) */
const TRUE_OIL_PALETTES: Record<string, { light: string; mid: string; deep: string; glow: string; shortLabel: string }> = {
  'pomegranate-seed': { light: '#E39A44', mid: '#B95B1E', deep: '#7A2A0E', glow: 'rgba(185,91,30,0.34)', shortLabel: 'Pomegranate Seed Oil' },
  'wild-rosehip': { light: '#EE9B36', mid: '#CF5C12', deep: '#8B2E08', glow: 'rgba(207,92,18,0.36)', shortLabel: 'Wild Rosehip Oil' },
  'saffron-argan': { light: '#FCD555', mid: '#E3960B', deep: '#A15800', glow: 'rgba(227,150,11,0.38)', shortLabel: 'Saffron Argan Oil' },
  'rosemary-essential': { light: '#E8E3A3', mid: '#C2BA57', deep: '#7D7B2B', glow: 'rgba(194,186,87,0.30)', shortLabel: 'Rosemary Oil' },
  'sweet-almond': { light: '#F9F0C4', mid: '#EBD380', deep: '#C4A042', glow: 'rgba(235,211,128,0.32)', shortLabel: 'Sweet Almond Oil' },
  'castor-cold-pressed': { light: '#F4DF86', mid: '#D4AB34', deep: '#8F6B13', glow: 'rgba(212,171,52,0.32)', shortLabel: 'Castor Oil' },
  'amla-argan-hair': { light: '#B4BD59', mid: '#6E7D28', deep: '#3C4A12', glow: 'rgba(110,125,40,0.32)', shortLabel: 'Amla & Argan Oil' },
  'culinary-argan': { light: '#EA9E32', mid: '#B85A0E', deep: '#6E2B04', glow: 'rgba(184,90,14,0.38)', shortLabel: 'Culinary Argan Oil' },
  'high-phenolic-olive': { light: '#C7CE45', mid: '#7E8F1A', deep: '#42510B', glow: 'rgba(126,143,26,0.35)', shortLabel: 'Extra Virgin Olive Oil' },
  'organic-sesame': { light: '#F3D26B', mid: '#D19A22', deep: '#8B5B0A', glow: 'rgba(209,154,34,0.34)', shortLabel: 'Sesame Seed Oil' },
  'wild-walnut': { light: '#E8C563', mid: '#B98723', deep: '#6E4A0B', glow: 'rgba(185,135,35,0.34)', shortLabel: 'Walnut Kernel Oil' },
  'moroccan-neroli': { light: '#FAF1C6', mid: '#E8CB72', deep: '#B8922E', glow: 'rgba(232,203,114,0.34)', shortLabel: 'Neroli Oil' },
  'atlas-cedarwood': { light: '#D8A252', mid: '#9B5F1E', deep: '#5C3108', glow: 'rgba(155,95,30,0.34)', shortLabel: 'Atlas Cedarwood Oil' },
  'organic-verbena': { light: '#ECEE98', mid: '#BBC442', deep: '#7A831B', glow: 'rgba(187,196,66,0.32)', shortLabel: 'Verbena Oil' },
  'wild-thyme-zaatar': { light: '#E5B85B', mid: '#B37A1E', deep: '#6E4409', glow: 'rgba(179,122,30,0.32)', shortLabel: 'Wild Thyme Oil' },
  'eucalyptus-globulus': { light: '#E4ECC8', mid: '#B6C98A', deep: '#6F8949', glow: 'rgba(182,201,138,0.28)', shortLabel: 'Eucalyptus Oil' },
  'wild-lavender': { light: '#F1ECC0', mid: '#CFC47A', deep: '#8E8342', glow: 'rgba(207,196,122,0.28)', shortLabel: 'Wild Lavender Oil' },
  'organic-chamomile': { light: '#F5E79F', mid: '#D4B64B', deep: '#94781F', glow: 'rgba(212,182,75,0.30)', shortLabel: 'Chamomile Oil' },
  'laurel-berry-leaf': { light: '#8BA24D', mid: '#476322', deep: '#22360D', glow: 'rgba(71,99,34,0.36)', shortLabel: 'Laurel Berry Oil' },
};

interface OilImageFrameProps {
  oil: OilProduct;
  alt: string;
  lang?: Language;
  aspectClass?: string;
  className?: string;
  showIndex?: boolean;
}

export function OilImageFrame({
  oil,
  alt,
  lang = 'en',
  aspectClass = 'aspect-[4/3]',
  className = '',
  showIndex = true,
}: OilImageFrameProps) {
  const [failed, setFailed] = useState(false);
  const src = MEDIA_ASSETS[oil.imageArchetype];
  const hasExactPhoto = DEDICATED_LABELED_PHOTO_IDS.has(oil.id);

  // 1. Exact dedicated DSLR photograph with matching printed ATLAS BOTANY bottle label
  if (hasExactPhoto && !failed && src) {
    return (
      <div className={`relative ${aspectClass} w-full overflow-hidden bg-[#EFECE6] ${className}`}>
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          style={{ objectPosition: oil.imagePosition || '50% 50%' }}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
        {showIndex && (
          <div className="absolute top-3 start-3 px-2.5 py-1 bg-[#FAF9F7]/90 backdrop-blur-xs text-[#181816] border border-[#E4E0D8]/80 font-mono text-[11px] tabular-nums tracking-wide">
            No. {oil.number}
          </div>
        )}
      </div>
    );
  }

  // 2. Remaining 19 oils: photorealistic sunlit Moroccan travertine backdrop + true-color transparent glass bottle with bold ATLAS BOTANY & exact oil name label
  const palette = TRUE_OIL_PALETTES[oil.id] || {
    light: '#F2DC86',
    mid: '#CA9A2E',
    deep: '#825811',
    glow: 'rgba(202,154,46,0.32)',
    shortLabel: oil.name.en,
  };
  const labelTitle = lang === 'en' ? palette.shortLabel : oil.name[lang];

  return (
    <div
      className={`relative ${aspectClass} w-full overflow-hidden bg-[#EAE3D5] flex items-center justify-center ${className}`}
    >
      {/* Soft-focus real Moroccan stone & courtyard depth backdrop */}
      {!failed && src && (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 w-full h-full object-cover scale-125 blur-[14px] brightness-[1.04] saturate-[0.82] opacity-65"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(246,241,231,0.55) 0%, rgba(235,227,211,0.45) 68%, rgba(208,194,170,0.88) 70%, rgba(190,175,149,0.92) 100%)',
        }}
      />

      {/* Sunlight caustic refraction pool matching the oil's real color */}
      <div
        aria-hidden="true"
        className="absolute bottom-[10%] left-1/2 -translate-x-1/2 w-[54%] h-[16%] rounded-full blur-md"
        style={{
          background: `radial-gradient(ellipse at center, ${palette.glow} 0%, rgba(0,0,0,0.16) 58%, transparent 80%)`,
        }}
      />

      {/* Realistic Transparent Clear Glass Dropper Bottle */}
      <div className="relative z-10 flex flex-col items-center justify-center h-[88%] transition-transform duration-500 ease-out group-hover:-translate-y-0.5">
        {/* Dropper Bulb */}
        <div
          className="w-[18%] h-[11%] rounded-t-full bg-gradient-to-r from-[#141413] via-[#34332F] to-[#111110] shadow-inner"
          style={{ minWidth: '18px', maxWidth: '28px' }}
        />
        {/* Brushed Gold Collar */}
        <div
          className="w-[29%] h-[8.5%] rounded-t-[2px] border-x border-t border-[#9B7B32]/60 shadow-sm"
          style={{
            minWidth: '30px',
            maxWidth: '46px',
            background:
              'linear-gradient(90deg, #9C7D36 0%, #DFC378 28%, #F3E0A4 46%, #B89344 72%, #7D6022 100%)',
          }}
        />
        {/* Glass Neck */}
        <div
          className="w-[24%] h-[3.5%] border-x border-white/60"
          style={{
            minWidth: '24px',
            maxWidth: '38px',
            background: 'linear-gradient(90deg, rgba(255,255,255,0.6), rgba(255,255,255,0.18), rgba(255,255,255,0.5))',
          }}
        />

        {/* Clear Glass Body Filled with True-Color Oil */}
        <div
          className="relative w-[108px] sm:w-[116px] md:w-[122px] h-[72%] rounded-t-[30px] rounded-b-[12px] overflow-hidden shadow-[0_14px_26px_rgba(24,20,14,0.22)] border border-white/65"
          style={{
            background: `linear-gradient(180deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.45) 7%, ${palette.light} 9%, ${palette.mid} 48%, ${palette.deep} 93%, #FFFFFF33 96%, ${palette.light} 100%)`,
          }}
          role="img"
          aria-label={alt}
        >
          {/* Glass Pipette visible faintly inside clear neck */}
          <div
            aria-hidden="true"
            className="absolute top-0 left-1/2 -translate-x-1/2 w-[5px] h-[15%] bg-gradient-to-r from-white/55 via-transparent to-white/40 border-x border-white/30"
          />
          {/* Left specular glass edge highlight */}
          <div
            aria-hidden="true"
            className="absolute inset-y-2 left-[6px] w-[7px] rounded-full bg-gradient-to-r from-white/65 via-white/25 to-transparent"
          />
          {/* Right warm edge refraction */}
          <div
            aria-hidden="true"
            className="absolute inset-y-2 right-[5px] w-[5px] rounded-full bg-gradient-to-l from-white/50 via-transparent to-transparent"
          />
          {/* Thick glass bottom meniscus */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[8px] border-t border-white/45 bg-gradient-to-t from-black/20 via-white/35 to-transparent"
          />

          {/* Ivory Cotton Gold-Bordered Label matching AtlasBotany brand */}
          <div
            className="relative z-10 mx-auto mt-[21%] w-[82%] h-[62%] px-1.5 py-2 flex flex-col items-center justify-between text-center shadow-[0_2px_8px_rgba(24,20,14,0.18)]"
            style={{
              background:
                'linear-gradient(105deg, #EDE5D4 0%, #FBF7EE 36%, #F6EFE2 70%, #E4D9C4 100%)',
            }}
          >
            <div className="w-full h-full border border-[#B99850] px-1 py-1.5 flex flex-col items-center justify-between">
              <AtlasEmblem className="w-5 h-3.5 text-[#9C7B32] shrink-0" />
              <div className="leading-[0.94] my-auto">
                <div className="font-display font-bold text-[12px] sm:text-[13px] tracking-[0.04em] text-[#1A1A16]">
                  ATLAS
                </div>
                <div className="font-display font-bold text-[12px] sm:text-[13px] tracking-[0.04em] text-[#1A1A16]">
                  BOTANY
                </div>
              </div>
              <div className="w-full border-t border-[#D6C296] pt-1">
                <div className="font-display font-semibold text-[9px] sm:text-[9.5px] leading-[1.12] text-[#2A2823] line-clamp-2">
                  {labelTitle}
                </div>
                <div className="text-[7px] text-[#6B5A38] tracking-wide mt-0.5">
                  100% Pure Organic
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showIndex && (
        <div className="absolute top-3 start-3 px-2.5 py-1 bg-[#FAF9F7]/90 backdrop-blur-xs text-[#181816] border border-[#E4E0D8]/80 font-mono text-[11px] tabular-nums tracking-wide flex items-center gap-1.5 z-20">
          <span
            className="w-2 h-2 rounded-full border border-black/15 shrink-0"
            style={{ backgroundColor: palette.mid }}
            aria-hidden="true"
          />
          <span>No. {oil.number}</span>
        </div>
      )}
    </div>
  );
}
