import React, { useEffect, useRef, useState } from 'react';
import { Film, Loader2, Music, Pause, Play, Square, Volume2 } from 'lucide-react';
import { MEDIA_IMAGE_BASES, USER_ATTACHED_ASSETS, USER_ATTACHED_BASES } from '../data/assets';
import { ResponsivePicture } from './BotanicalVisual';
import { OILS } from '../data/oils';
import { TRANSLATIONS } from '../data/translations';
import { buildHeroNarration, buildProductNarration } from '../utils/voiceNarration';
import type { Language } from '../types';

interface AtelierSectionProps {
  lang: Language;
  ambientPlaying: boolean;
  onToggleAmbient: () => void;
  onPlayVoice: (text: string, id: string) => Promise<void>;
  activeVoiceId: string | null;
  loadingVoiceId: string | null;
  onStopVoice: () => void;
}

const SLIDE_KEYS: {
  id: string;
  base?: string;
  src?: string;
  fit?: 'cover' | 'contain';
  conceptBadge?: Record<Language, string>;
  captionByLang: Record<Language, string>;
}[] = [
  {
    id: 'hero',
    base: MEDIA_IMAGE_BASES.hero,
    captionByLang: {
      en: '01 · Moroccan Botanical Collection — cold-pressed oils, floral waters & hammam essentials in clear glass',
      fr: '01 · Collection Botanique Marocaine — huiles pressées à froid, eaux florales et soins du hammam en verre transparent',
      de: '01 · Marokkanische Pflanzenkollektion — kaltgepresste Öle, Blütenwasser und Hammam-Pflege in Klarglas',
      es: '01 · Colección Botánica Marroquí — aceites prensados en frío, aguas florales y rituales de hammam en vidrio transparente',
      zh: '01 · 摩洛哥植萃系列 — 透明玻璃瓶装冷压植物油、花水纯露与摩洛哥浴护理',
      ar: '01 · المجموعة النباتية المغربية — زيوت معصورة على البارد ومياه زهرية وعناية بالحمام في زجاج شفاف',
    },
  },
  {
    id: 'argan',
    base: MEDIA_IMAGE_BASES.argan,
    captionByLang: {
      en: '02 · Cosmetic Argan Oil — unroasted 30 mL clear glass bottle in warm morning light',
      fr: '02 · Huile d’argan cosmétique — flacon verre transparent 30 ml sous la lumière du matin',
      de: '02 · Kosmetisches Arganöl — 30 ml Klarglasflasche im warmen Morgenlicht',
      es: '02 · Aceite de argán cosmético — frasco de vidrio transparente de 30 ml con luz cálida',
      zh: '02 · 护肤阿甘油 — 晨光中的 30 ml 透明玻璃瓶',
      ar: '02 · زيت الأركان التجميلي — زجاجة شفافة سعة 30 مل تحت ضوء الصباح الدافئ',
    },
  },
  {
    id: 'cooperative',
    base: MEDIA_IMAGE_BASES.cooperative,
    captionByLang: {
      en: '03 · Moroccan craft & harvest — traditional botanical preparation in warm sunlight',
      fr: '03 · Savoir-faire et récolte au Maroc — préparation botanique traditionnelle au soleil',
      de: '03 · Marokkanisches Handwerk & Ernte — traditionelle Pflanzenverarbeitung im Sonnenlicht',
      es: '03 · Artesanía y cosecha marroquí — preparación botánica tradicional bajo luz cálida',
      zh: '03 · 摩洛哥传统工艺与采收 — 暖阳下的植萃手作',
      ar: '03 · الحرفة والحصاد المغربي — تحضير نباتي تقليدي تحت أشعة الشمس الدافئة',
    },
  },
  {
    id: 'courtyard',
    base: USER_ATTACHED_BASES.courtyardShowcase,
    captionByLang: {
      en: '04 · AtlasBotany collection — Moroccan courtyard showcase',
      fr: '04 · Collection AtlasBotany — mise en scène cour marocaine',
      de: '04 · AtlasBotany-Kollektion — marokkanische Innenhofszene',
      es: '04 · Colección AtlasBotany — patio marroquí',
      zh: '04 · AtlasBotany 系列 — 摩洛哥庭院陈列',
      ar: '04 · مجموعة أطلس بوتاني — عرض في فناء مغربي',
    },
  },
  {
    id: 'mockup',
    src: USER_ATTACHED_ASSETS.conceptMockup,
    fit: 'contain',
    captionByLang: {
      en: '05 · Editorial identity — AtlasBotany visual study and Moroccan palette',
      fr: '05 · Identité éditoriale — étude visuelle AtlasBotany et palette marocaine',
      de: '05 · Markenidentität — AtlasBotany-Gestaltung und marokkanische Farbpalette',
      es: '05 · Identidad editorial — estudio visual AtlasBotany y paleta marroquí',
      zh: '05 · 品牌视觉美学 — AtlasBotany 摩洛哥色彩与版式',
      ar: '05 · الهوية البصرية — لوحة ألوان وطابع أطلس بوتاني المغربي',
    },
  },
];

export function AtelierSection({
  lang,
  ambientPlaying,
  onToggleAmbient,
  onPlayVoice,
  activeVoiceId,
  loadingVoiceId,
  onStopVoice,
}: AtelierSectionProps) {
  const t = TRANSLATIONS[lang];
  const [tab, setTab] = useState<'film' | 'music' | 'voice'>('film');
  const [filmPlaying, setFilmPlaying] = useState(true);
  const [slideIdx, setSlideIdx] = useState(0);

  const [selectedOilId, setSelectedOilId] = useState('story');
  const [musicPrompt, setMusicPrompt] = useState(
    'Calm acoustic oud and soft frame drum ambient atmosphere.'
  );
  const [musicLoading, setMusicLoading] = useState(false);
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [musicError, setMusicError] = useState<string | null>(null);

  const [videoPrompt, setVideoPrompt] = useState(
    'Slow-motion close-up of golden unroasted argan oil falling from a glass pipette onto pale limestone.'
  );
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const musicUrlRef = useRef<string | null>(null);
  const videoUrlRef = useRef<string | null>(null);

  useEffect(() => {
    musicUrlRef.current = musicUrl;
  }, [musicUrl]);

  useEffect(() => {
    videoUrlRef.current = videoUrl;
  }, [videoUrl]);

  useEffect(() => {
    return () => {
      if (musicUrlRef.current) URL.revokeObjectURL(musicUrlRef.current);
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
    };
  }, []);

  useEffect(() => {
    if (!filmPlaying || videoUrl) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % SLIDE_KEYS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [filmPlaying, videoUrl]);

  const handleGenerateMusic = async () => {
    if (!musicPrompt.trim()) return;
    setMusicLoading(true);
    setMusicError(null);
    try {
      const res = await fetch('/api/media/music', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: musicPrompt.trim() }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || t.atelier.musicErrorFallback);
      }
      const blob = await res.blob();
      if (musicUrl) URL.revokeObjectURL(musicUrl);
      setMusicUrl(URL.createObjectURL(blob));
    } catch (err) {
      setMusicError(err instanceof Error ? err.message : t.atelier.musicErrorFallback);
    } finally {
      setMusicLoading(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!videoPrompt.trim()) return;
    setVideoLoading(true);
    setVideoError(null);
    try {
      const res = await fetch('/api/media/video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: videoPrompt.trim() }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || t.atelier.videoErrorFallback);
      }
      const blob = await res.blob();
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      setVideoUrl(URL.createObjectURL(blob));
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : t.atelier.videoErrorFallback);
    } finally {
      setVideoLoading(false);
    }
  };

  const currentSlide = SLIDE_KEYS[slideIdx];
  const selectedOil = OILS.find((o) => o.id === selectedOilId);
  const voiceTranscript = selectedOil
    ? buildProductNarration(selectedOil, lang)
    : buildHeroNarration(lang);

  return (
    <section id="atelier" className="scroll-mt-36 py-20 lg:py-24 surface-tadelakt border-y border-[#B5C3A9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#B5C3A9]">
          <div>
            <p className="font-display text-sm font-bold uppercase tracking-[0.18em] text-[#74562B]">
              {t.atelier.kicker}
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#151C12] mt-2">
              {t.atelier.heading}
            </h2>
            <p className="text-sm text-[#485042] mt-2 max-w-2xl leading-relaxed">
              {t.atelier.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'film', label: t.atelier.tabFilm, Icon: Film },
                { id: 'music', label: t.atelier.tabMusic, Icon: Music },
                { id: 'voice', label: t.atelier.tabVoice, Icon: Volume2 },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-4 py-2 text-xs font-medium border flex items-center gap-2 transition-colors cursor-pointer ${
                  tab === id
                    ? 'bg-[#2A3423] text-[#FDFCF9] border-[#2A3423]'
                    : 'bg-[#FDFCF9] text-[#181D15] border-[#BAC6B0] hover:border-[#2A3423]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Media Preview Stage */}
          <div className="lg:col-span-7 space-y-3">
            <div className="p-2 bg-[#FDFCF9] border border-[#BAC6B0] shadow-[0_14px_34px_rgba(24,29,21,0.12)]">
              <div className="relative aspect-[16/9] bg-[#181D15] overflow-hidden">
                {videoUrl ? (
                  <video src={videoUrl} controls className="w-full h-full object-cover" />
                ) : (
                  <>
                    {currentSlide.base ? (
                      <ResponsivePicture
                        base={currentSlide.base}
                        alt={currentSlide.captionByLang[lang]}
                        width={1200}
                        height={675}
                        sizes="(max-width: 1024px) 100vw, 58vw"
                        className={`w-full h-full ${currentSlide.fit === 'contain' ? 'object-contain bg-[#181D15]' : 'object-cover'}`}
                      />
                    ) : (
                      <img
                        src={currentSlide.src}
                        alt={currentSlide.captionByLang[lang]}
                        width={1200}
                        height={675}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className={`w-full h-full ${currentSlide.fit === 'contain' ? 'object-contain bg-[#181D15]' : 'object-cover'}`}
                      />
                    )}
                    {currentSlide.conceptBadge && (
                      <span className="absolute top-3 start-3 px-2.5 py-1 bg-[#181D15]/85 text-[#FDFCF9] border border-[#FDFCF9]/25 font-mono text-[10px] uppercase tracking-[0.14em]">
                        {currentSlide.conceptBadge[lang]}
                      </span>
                    )}
                  </>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#181D15]/88 via-[#181D15]/45 to-transparent p-4 flex items-end justify-between gap-4">
                  <p className="text-xs text-[#FDFCF9] leading-snug max-w-xl">
                    {currentSlide.captionByLang[lang]}
                  </p>
                  {!videoUrl && (
                    <button
                      type="button"
                      onClick={() => setFilmPlaying((p) => !p)}
                      aria-pressed={!filmPlaying}
                      aria-label={filmPlaying ? t.atelier.pauseFilm : t.atelier.playFilm}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FDFCF9]/95 text-[#181D15] hover:bg-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      {filmPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{filmPlaying ? t.atelier.pauseFilm : t.atelier.playFilm}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {!videoUrl && (
              <div className="flex items-center gap-2">
                {SLIDE_KEYS.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`${t.atelier.slideLabel} ${idx + 1}`}
                    className={`h-1.5 flex-1 transition-colors cursor-pointer ${
                      idx === slideIdx ? 'bg-[#2A3423]' : 'bg-[#AAB89E] hover:bg-[#8B6B3E]'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Controls panel */}
          <div className="lg:col-span-5 bg-[#FDFCF9] border border-[#BAC6B0] p-6 space-y-5 shadow-[0_8px_24px_rgba(24,29,21,0.08)]">
            {tab === 'film' && (
              <div className="space-y-4">
                <label htmlFor="atelier-video-prompt" className="block text-xs uppercase tracking-[0.14em] text-[#2A3423] font-medium">
                  {t.atelier.videoPromptLabel}
                </label>
                <textarea
                  id="atelier-video-prompt"
                  rows={3}
                  value={videoPrompt}
                  onChange={(e) => setVideoPrompt(e.target.value)}
                  placeholder={t.atelier.videoPlaceholder}
                  className="w-full p-3 bg-[#EEF2EA] border border-[#BAC6B0] text-xs text-[#181D15] outline-none focus:bg-[#FDFCF9] focus:border-[#2A3423] resize-none transition-colors"
                />
                <p className="text-[11px] text-[#5D6656] leading-relaxed">{t.atelier.paidNotice}</p>
                {videoError && (
                  <p role="alert" className="text-xs text-[#7B281E] bg-[#FDF4F2] border border-[#E7C6C0] p-2.5">
                    {videoError}
                  </p>
                )}
                <button
                  type="button"
                  disabled={videoLoading}
                  onClick={handleGenerateVideo}
                  className="w-full py-3 bg-[#2A3423] hover:bg-[#181D15] text-[#FDFCF9] disabled:opacity-60 text-xs uppercase tracking-[0.14em] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {videoLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      {t.atelier.videoGenerating}
                    </>
                  ) : (
                    t.atelier.videoButton
                  )}
                </button>
              </div>
            )}

            {tab === 'music' && (
              <div className="space-y-4">
                <div className="pb-4 border-b border-[#E5EAE0] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#181D15]">{t.atelier.ambientLabel}</p>
                    <p className="text-[11px] text-[#5D6656]">{t.atelier.ambientSubtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleAmbient}
                    className={`shrink-0 px-3 py-1.5 border text-xs font-medium transition-colors cursor-pointer ${
                      ambientPlaying
                        ? 'border-[#2A3423] bg-[#2A3423] text-[#FDFCF9]'
                        : 'border-[#2A3423] text-[#181D15] hover:bg-[#2A3423] hover:text-[#FDFCF9]'
                    }`}
                  >
                    {ambientPlaying ? t.atelier.ambientToggleStop : t.atelier.ambientTogglePlay}
                  </button>
                </div>

                <label htmlFor="atelier-music-prompt" className="block text-xs uppercase tracking-[0.14em] text-[#2A3423] font-medium">
                  {t.atelier.musicPromptLabel}
                </label>
                <textarea
                  id="atelier-music-prompt"
                  rows={3}
                  value={musicPrompt}
                  onChange={(e) => setMusicPrompt(e.target.value)}
                  placeholder={t.atelier.musicPlaceholder}
                  className="w-full p-3 bg-[#EEF2EA] border border-[#BAC6B0] text-xs text-[#181D15] outline-none focus:bg-[#FDFCF9] focus:border-[#2A3423] resize-none transition-colors"
                />
                <p className="text-[11px] text-[#5D6656] leading-relaxed">{t.atelier.paidNotice}</p>
                {musicError && (
                  <p role="alert" className="text-xs text-[#7B281E] bg-[#FDF4F2] border border-[#E7C6C0] p-2.5">
                    {musicError}
                  </p>
                )}
                {musicUrl && <audio src={musicUrl} controls className="w-full" />}
                <button
                  type="button"
                  disabled={musicLoading}
                  onClick={handleGenerateMusic}
                  className="w-full py-3 bg-[#2A3423] hover:bg-[#181D15] text-[#FDFCF9] disabled:opacity-60 text-xs uppercase tracking-[0.14em] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {musicLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      {t.atelier.musicGenerating}
                    </>
                  ) : (
                    t.atelier.musicButton
                  )}
                </button>
              </div>
            )}

            {tab === 'voice' && (
              <div className="space-y-4">
                <label htmlFor="atelier-voice-select" className="block text-xs uppercase tracking-[0.14em] text-[#2A3423] font-medium">
                  {t.atelier.narrationPrompt}
                </label>
                <select
                  id="atelier-voice-select"
                  value={selectedOilId}
                  onChange={(e) => setSelectedOilId(e.target.value)}
                  className="w-full p-2.5 bg-[#EEF2EA] border border-[#BAC6B0] text-xs text-[#181D15] outline-none focus:bg-[#FDFCF9] focus:border-[#2A3423] transition-colors"
                >
                  <option value="story">{t.hero.kicker}</option>
                  {OILS.map((oil) => (
                    <option key={oil.id} value={oil.id}>
                      No. {oil.number} — {oil.name[lang]}
                    </option>
                  ))}
                </select>

                <div className="p-3.5 bg-[#EEF2EA] border border-[#BAC6B0] text-[11px] text-[#485042] leading-relaxed">
                  <div className="uppercase tracking-[0.14em] text-[10px] text-[#8B6B3E] font-medium mb-1">
                    {t.atelier.transcriptLabel}
                  </div>
                  {voiceTranscript}
                </div>

                {activeVoiceId === `atelier-${selectedOilId}` ? (
                  <button
                    type="button"
                    onClick={onStopVoice}
                    className="w-full py-3 border border-[#2A3423] bg-[#2A3423]/12 text-[#2A3423] text-xs uppercase tracking-[0.14em] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                      <span className="w-0.5 h-2 bg-current animate-sound-bar-1" />
                      <span className="w-0.5 h-3 bg-current animate-sound-bar-2" />
                      <span className="w-0.5 h-2 bg-current animate-sound-bar-3" />
                    </span>
                    <Square className="w-3 h-3 fill-current" />
                    {t.hero.stopAudio}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={loadingVoiceId === `atelier-${selectedOilId}`}
                    onClick={() => onPlayVoice(voiceTranscript, `atelier-${selectedOilId}`)}
                    className="w-full py-3 bg-[#2A3423] hover:bg-[#181D15] text-[#FDFCF9] disabled:opacity-60 text-xs uppercase tracking-[0.14em] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {loadingVoiceId === `atelier-${selectedOilId}` ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        {t.atelier.narrationGenerating}
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        {t.atelier.narrationButton}
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
