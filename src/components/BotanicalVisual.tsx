import React, { useState } from 'react';
import {
  imageSrcSet,
  imageUrl,
  MEDIA_IMAGE_BASES,
  REFERENCE_PACKSHOT_IDS,
  SKU_IMAGE_BASES,
} from '../data/assets';
import { getTranslation } from '../data/locales/runtime';
import type { CatalogProduct, Language } from '../types';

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

/**
 * Quiet architectural botanical rule used sparingly to pace major editorial chapters.
 */
export function BotanicalDivider({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-4 text-[#2A3423]/65 ${className}`}
    >
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#AEBC9F] to-[#8E9F7F]" />
      <AtlasEmblem className="w-5 h-4 shrink-0" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#AEBC9F] to-[#8E9F7F]" />
    </div>
  );
}

interface ResponsivePictureProps {
  base: string;
  alt: string;
  width: number;
  height: number;
  sizes: string;
  className?: string;
  priority?: boolean;
  thumbnail?: boolean;
  objectPosition?: string;
  onError?: () => void;
}

export function ResponsivePicture({
  base,
  alt,
  width,
  height,
  sizes,
  className = 'w-full h-full object-cover',
  priority = false,
  thumbnail = false,
  objectPosition,
  onError,
}: ResponsivePictureProps) {
  if (thumbnail) {
    return (
      <img
        src={imageUrl(base, 400, 'webp')}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={onError}
        style={objectPosition ? { objectPosition } : undefined}
        className={className}
      />
    );
  }
  return (
    <picture className="block w-full h-full">
      <source type="image/avif" srcSet={imageSrcSet(base, 'avif')} sizes={sizes} />
      <source type="image/webp" srcSet={imageSrcSet(base, 'webp')} sizes={sizes} />
      <img
        src={imageUrl(base, priority ? 1200 : 800, 'webp')}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
        referrerPolicy="no-referrer"
        onError={onError}
        style={objectPosition ? { objectPosition } : undefined}
        className={className}
      />
    </picture>
  );
}

/**
 * Restrained reference-range oil palettes (top highlight -> body -> refraction base).
 * These are illustrative previews pending neutral-light photographs of actual batches.
 */
const ILLUSTRATIVE_OIL_PALETTES: Record<string, { light: string; mid: string; deep: string; glow: string }> = {
  'prickly-pear-seed': { light: '#ECEBA8', mid: '#D8D684', deep: '#9FA34E', glow: 'rgba(159,163,78,0.28)' },
  'damask-rose-elixir': { light: '#EFE1A8', mid: '#CEB46B', deep: '#9A7D38', glow: 'rgba(182,150,74,0.26)' },
  'pomegranate-seed': { light: '#F7EBA8', mid: '#EBD37A', deep: '#C9A63F', glow: 'rgba(201,166,63,0.28)' },
  'wild-rosehip': { light: '#EBB46B', mid: '#C67B3E', deep: '#8B4D1E', glow: 'rgba(198,123,62,0.28)' },
  'saffron-argan': { light: '#F3DC84', mid: '#C6952B', deep: '#8F6412', glow: 'rgba(198,149,43,0.28)' },
  'nigella-black-seed': { light: '#A87C44', mid: '#6D4A22', deep: '#3E2810', glow: 'rgba(109,74,34,0.32)' },
  'rosemary-essential': { light: '#FAF7D8', mid: '#F2EEA8', deep: '#CBC46D', glow: 'rgba(203,196,109,0.22)' },
  'sweet-almond': { light: '#F9F4DF', mid: '#E9DFB8', deep: '#C4B37E', glow: 'rgba(196,179,126,0.22)' },
  'castor-cold-pressed': { light: '#F7EED0', mid: '#E4D29A', deep: '#B8A05E', glow: 'rgba(184,160,94,0.24)' },
  'amla-argan-hair': { light: '#DDD696', mid: '#B4A95B', deep: '#7B7235', glow: 'rgba(123,114,53,0.25)' },
  'culinary-argan': { light: '#E1AB66', mid: '#A66A2C', deep: '#6E3E11', glow: 'rgba(166,106,44,0.30)' },
  'high-phenolic-olive': { light: '#C8CE78', mid: '#8E9946', deep: '#596326', glow: 'rgba(142,153,70,0.26)' },
  'organic-sesame': { light: '#EBDA9E', mid: '#C9AD62', deep: '#967B35', glow: 'rgba(150,123,53,0.24)' },
  'wild-walnut': { light: '#D6B97D', mid: '#A78448', deep: '#705425', glow: 'rgba(112,84,37,0.26)' },
  'moroccan-neroli': { light: '#FAF4DC', mid: '#E8DAA0', deep: '#BDAA68', glow: 'rgba(189,170,104,0.22)' },
  'atlas-cedarwood': { light: '#E8CE96', mid: '#C6A05A', deep: '#8B692C', glow: 'rgba(139,105,44,0.26)' },
  'organic-verbena': { light: '#F9F6D2', mid: '#ECE89E', deep: '#C2BA63', glow: 'rgba(194,186,99,0.22)' },
  'wild-thyme-zaatar': { light: '#EFE4B2', mid: '#D9C882', deep: '#A39048', glow: 'rgba(163,144,72,0.24)' },
  'blue-tansy': { light: '#3A6AB8', mid: '#1F4B8E', deep: '#102B5C', glow: 'rgba(31,75,142,0.34)' },
  'eucalyptus-globulus': { light: '#F7F7DE', mid: '#F1F0CB', deep: '#C4C58A', glow: 'rgba(196,197,138,0.20)' },
  'wild-lavender': { light: '#F8F4D8', mid: '#EAE3AA', deep: '#BDB46D', glow: 'rgba(189,180,109,0.20)' },
  'organic-chamomile': { light: '#FBF5D6', mid: '#EFE4A8', deep: '#C6B668', glow: 'rgba(198,182,104,0.22)' },
  'laurel-berry-leaf': { light: '#C8D0B6', mid: '#97A280', deep: '#646F50', glow: 'rgba(100,111,80,0.22)' },
};

const PREVIEW_TAG: Record<Language, string> = {
  en: 'Studio edition',
  fr: 'Édition studio',
  de: 'Studio-Ansicht',
  es: 'Vista de estudio',
  zh: '棚拍展示',
  ar: 'عرض استوديو',
};

const REF_SHOT_TAG: Record<Language, string> = {
  en: '100 mL glass bottle',
  fr: 'Flacon verre 100 ml',
  de: '100 ml Glasflasche',
  es: 'Frasco de vidrio 100 ml',
  zh: '100 ml 玻璃瓶',
  ar: 'زجاجة 100 مل',
};

interface OilImageFrameProps {
  oil: CatalogProduct;
  alt: string;
  lang?: Language;
  aspectClass?: string;
  className?: string;
  showIndex?: boolean;
  showBadges?: boolean;
  showPreviewTag?: boolean;
  priority?: boolean;
  thumbnail?: boolean;
  sizes?: string;
}

export function OilImageFrame({
  oil,
  alt,
  lang = 'en',
  aspectClass = 'aspect-[4/3]',
  className = '',
  showIndex = true,
  showBadges = true,
  showPreviewTag = false,
  priority = false,
  thumbnail = false,
  sizes = '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw',
}: OilImageFrameProps) {
  const [failed, setFailed] = useState(false);
  const hasRefPackshot = REFERENCE_PACKSHOT_IDS.has(oil.id);
  const isOil = 'formulationType' in oil;
  const dedicatedBase =
    SKU_IMAGE_BASES[oil.id] ||
    (hasRefPackshot || !isOil ? MEDIA_IMAGE_BASES[oil.imageArchetype] : undefined);
  const t = getTranslation(lang);

  if (dedicatedBase && !failed) {
    return (
      <div className={`relative ${aspectClass} w-full overflow-hidden bg-[#ECEFE8] ${className}`}>
        <ResponsivePicture
          base={dedicatedBase}
          alt={alt}
          width={thumbnail ? 400 : 800}
          height={thumbnail ? 500 : 1000}
          sizes={sizes}
          priority={priority}
          thumbnail={thumbnail}
          objectPosition={hasRefPackshot ? oil.imagePosition || '50% 50%' : '50% 50%'}
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
        />
        {showBadges && showIndex && (
          <div className="absolute top-3 start-3 px-2.5 py-1 bg-[#FDFCF9]/94 backdrop-blur-xs text-[#181D15] border border-[#BAC6B0] font-mono text-[11px] tabular-nums tracking-wide">
            No. {oil.number}
          </div>
        )}
        {showBadges && showPreviewTag && (
          <div className="absolute bottom-2.5 end-2.5 px-2 py-0.5 bg-[#181D15]/78 text-[#FDFCF9] text-[10px] tracking-wide">
            {hasRefPackshot ? REF_SHOT_TAG[lang] : PREVIEW_TAG[lang]}
          </div>
        )}
      </div>
    );
  }

  const palette = ILLUSTRATIVE_OIL_PALETTES[oil.id] || {
    light: '#F5EBC4',
    mid: '#D4B96E',
    deep: '#9C8038',
    glow: 'rgba(156,128,56,0.22)',
  };

  return (
    <div
      className={`relative ${aspectClass} w-full overflow-hidden bg-[#ECEFE8] flex items-center justify-center ${className}`}
    >
      {/* Clean mineral studio sweep */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, #F4F6F1 0%, #E9EEE4 66%, #DAE2D3 69%, #CDD7C4 100%)',
        }}
      />

      {/* Soft caustic shadow matching the illustrative oil tone */}
      <div
        aria-hidden="true"
        className="absolute bottom-[10%] start-1/2 -translate-x-1/2 rtl:translate-x-1/2 w-[50%] h-[14%] rounded-full blur-md"
        style={{
          background: `radial-gradient(ellipse at center, ${palette.glow} 0%, rgba(24,20,14,0.12) 60%, transparent 82%)`,
        }}
      />

      {/* Illustrative Transparent Clear Glass Bottle */}
      <div className="relative z-10 flex flex-col items-center justify-center h-[86%] transition-transform duration-500 ease-out group-hover:-translate-y-0.5">
        <div
          className="w-[18%] h-[11%] rounded-t-full bg-gradient-to-r from-[#1E1D1A] via-[#3A3934] to-[#1A1916]"
          style={{ minWidth: '18px', maxWidth: '28px' }}
        />
        <div
          className="w-[29%] h-[8%] rounded-t-[2px] border-x border-t border-[#9B7B32]/50"
          style={{
            minWidth: '30px',
            maxWidth: '46px',
            background:
              'linear-gradient(90deg, #9C7D36 0%, #DFC378 30%, #F3E0A4 48%, #B89344 74%, #7D6022 100%)',
          }}
        />
        <div
          className="w-[24%] h-[3.5%] border-x border-white/70"
          style={{
            minWidth: '24px',
            maxWidth: '38px',
            background: 'linear-gradient(90deg, rgba(255,255,255,0.65), rgba(255,255,255,0.2), rgba(255,255,255,0.55))',
          }}
        />

        <div
          className="relative w-[108px] sm:w-[116px] md:w-[122px] h-[72%] rounded-t-[30px] rounded-b-[12px] overflow-hidden shadow-[0_12px_24px_rgba(24,20,14,0.16)] border border-white/75"
          style={{
            background: `linear-gradient(180deg, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0.52) 7%, ${palette.light} 9%, ${palette.mid} 48%, ${palette.deep} 93%, #FFFFFF44 96%, ${palette.light} 100%)`,
          }}
          role="img"
          aria-label={alt}
        >
          <div
            aria-hidden="true"
            className="absolute top-0 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 w-[5px] h-[15%] bg-gradient-to-r from-white/55 via-transparent to-white/40 border-x border-white/30"
          />
          <div
            aria-hidden="true"
            className="absolute inset-y-2 left-[6px] w-[6px] rounded-full bg-gradient-to-r from-white/65 via-white/25 to-transparent"
          />
          <div
            aria-hidden="true"
            className="absolute inset-y-2 right-[5px] w-[4px] rounded-full bg-gradient-to-l from-white/45 via-transparent to-transparent"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[8px] border-t border-white/45 bg-gradient-to-t from-black/15 via-white/35 to-transparent"
          />

          {/* Honest draft cotton label — no unverified "100% Pure Organic" claim */}
          <div
            className="relative z-10 mx-auto mt-[21%] w-[82%] h-[62%] px-1.5 py-2 flex flex-col items-center justify-between text-center shadow-[0_2px_8px_rgba(24,20,14,0.14)]"
            style={{
              background:
                'linear-gradient(105deg, #EDE5D4 0%, #FBF7EE 36%, #F6EFE2 70%, #E4D9C4 100%)',
            }}
          >
            <div className="w-full h-full border border-[#B99850]/85 px-1 py-1.5 flex flex-col items-center justify-between">
              <AtlasEmblem className="w-5 h-3.5 text-[#82673C] shrink-0" />
              <div className="leading-[0.94] my-auto">
                <div className="font-display font-bold text-[12px] sm:text-[13px] tracking-[0.04em] text-[#1A1A16]">
                  ATLAS
                </div>
                <div className="font-display font-bold text-[12px] sm:text-[13px] tracking-[0.04em] text-[#1A1A16]">
                  BOTANY
                </div>
              </div>
              <div className="w-full border-t border-[#D6C296] pt-1">
                <div className="font-display font-semibold text-[8.5px] sm:text-[9px] leading-[1.12] text-[#2A2823] line-clamp-2">
                  {oil.name[lang]}
                </div>
                <div className="text-[7px] text-[#6B5A38] tracking-wide mt-0.5 uppercase">
                  {'formulationType' in oil ? t.formulationLabels[oil.formulationType] : oil.collection.replace('_', ' ')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showBadges && showIndex && (
        <div className="absolute top-3 start-3 px-2.5 py-1 bg-[#FDFCF9]/94 backdrop-blur-xs text-[#181D15] border border-[#BAC6B0] font-mono text-[11px] tabular-nums tracking-wide z-20">
          <span>No. {oil.number}</span>
        </div>
      )}

      {showBadges && showPreviewTag && (
        <div className="absolute bottom-2.5 end-2.5 px-2 py-0.5 bg-[#FDFCF9]/94 border border-[#BAC6B0] text-[#485042] text-[10px] tracking-wide z-20">
          {PREVIEW_TAG[lang]}
        </div>
      )}
    </div>
  );
}
