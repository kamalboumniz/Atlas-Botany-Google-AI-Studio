import React, { useEffect, useRef, useState } from 'react';
import { Film, Loader2, Music, Pause, Play, Square, Volume2 } from 'lucide-react';
import { MEDIA_IMAGE_BASES, USER_ATTACHED_ASSETS, USER_ATTACHED_BASES } from '../data/assets';
import { ResponsivePicture } from './BotanicalVisual';
import { OILS } from '../data/oils';
import { TRANSLATIONS } from '../data/translations';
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
      en: '01 · Concept showcase — replacement photography pending for rose, black seed, and blue tansy SKUs',
      fr: '01 · Visuel de concept — photos de remplacement en attente pour rose, nigelle et tanaisie bleue',
      de: '01 · Konzeptbild — Ersatzfotos für Rose, Schwarzkümmel und Blaues Rainfarn ausstehend',
      es: '01 · Imagen conceptual — fotos de reemplazo pendientes para rosa, comino negro y tanaceto azul',
      zh: '01 · 概念展示 — 玫瑰浸萃油、黑种草油与蓝艾菊实拍图待替换',
      ar: '01 · عرض تصوري — بانتظار صور بديلة للورد وحبة البركة والتانسي الأزرق',
    },
  },
  {
    id: 'argan',
    base: MEDIA_IMAGE_BASES.argan,
    captionByLang: {
      en: '02 · Cosmetic Argan Oil — 30 mL studio preview under warm natural light',
      fr: '02 · Huile d’argan cosmétique — aperçu studio 30 ml sous lumière naturelle chaude',
      de: '02 · Kosmetisches Arganöl — Studio-Vorschau 30 ml bei warmem Tageslicht',
      es: '02 · Aceite de argán cosmético — vista previa de estudio 30 ml con luz cálida',
      zh: '02 · 护肤阿甘油 — 暖光 30 ml 棚拍示意图',
      ar: '02 · زيت الأركان التجميلي — معاينة استوديو سعة 30 مل بضوء طبيعي دافئ',
    },
  },
  {
    id: 'cooperative',
    base: MEDIA_IMAGE_BASES.cooperative,
    captionByLang: {
      en: '03 · Illustrative cooperative scene — documentary photography and consent pending',
      fr: '03 · Scène illustrative — photographies documentaires et autorisations en attente',
      de: '03 · Illustrative Szene — dokumentarische Fotos und Freigaben ausstehend',
      es: '03 · Escena ilustrativa — fotografía documental y consentimiento pendientes',
      zh: '03 · 合作社示意场景 — 纪实摄影与肖像授权待确认',
      ar: '03 · مشهد توضيحي — الصور الوثائقية والموافقات قيد الانتظار',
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
    conceptBadge: {
      en: 'Design concept',
      fr: 'Concept graphique',
      de: 'Designkonzept',
      es: 'Concepto de diseño',
      zh: '视觉概念稿',
      ar: 'تصور تصميمي',
    },
    captionByLang: {
      en: '05 · Homepage design concept (static artwork, non-interactive preview)',
      fr: '05 · Concept de page d’accueil (visuel statique non interactif)',
      de: '05 · Startseiten-Designkonzept (statisches Vorschaubild)',
      es: '05 · Concepto visual de portada (imagen estática no interactiva)',
      zh: '05 · 首页视觉概念稿（静态示意图，非交互界面）',
      ar: '05 · تصور تصميمي للصفحة الرئيسية (صورة ثابتة غير تفاعلية)',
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
    ? `${selectedOil.name[lang]}. ${selectedOil.description[lang]} ${selectedOil.safetyNote[lang]}`
    : `${t.hero.title} ${t.hero.subtitle}`;

  return (
    <section id="atelier" className="py-20 bg-[#F2EFE8] border-y border-[#E4E0D8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#DDD7CB]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#4F533A] font-medium">
              {t.atelier.kicker}
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#181816] mt-2">
              {t.atelier.heading}
            </h2>
            <p className="text-sm text-[#5C584F] mt-2 max-w-2xl leading-relaxed">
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
                    ? 'bg-[#181816] text-[#FAF9F7] border-[#181816]'
                    : 'bg-white text-[#181816] border-[#D7D2C7] hover:border-[#181816]'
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
            <div className="relative aspect-[16/9] bg-[#181816] overflow-hidden border border-[#DDD7CB]">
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
                      className={`w-full h-full ${currentSlide.fit === 'contain' ? 'object-contain bg-[#181816]' : 'object-cover'}`}
                    />
                  ) : (
                    <img
                      src={currentSlide.src}
                      alt={currentSlide.captionByLang[lang]}
                      loading="lazy"
                      decoding="async"
                      className={`w-full h-full ${currentSlide.fit === 'contain' ? 'object-contain bg-[#181816]' : 'object-cover'}`}
                    />
                  )}
                  {currentSlide.conceptBadge && (
                    <span className="absolute top-3 start-3 px-2.5 py-1 bg-[#181816]/85 text-[#FAF9F7] border border-[#FAF9F7]/25 font-mono text-[10px] uppercase tracking-[0.14em]">
                      {currentSlide.conceptBadge[lang]}
                    </span>
                  )}
                </>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#181816]/85 via-[#181816]/45 to-transparent p-4 flex items-end justify-between gap-4">
                <p className="text-xs text-[#FAF9F7] leading-snug max-w-xl">
                  {currentSlide.captionByLang[lang]}
                </p>
                {!videoUrl && (
                  <button
                    type="button"
                    onClick={() => setFilmPlaying((p) => !p)}
                    aria-pressed={!filmPlaying}
                    aria-label={filmPlaying ? t.atelier.pauseFilm : t.atelier.playFilm}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF9F7]/92 text-[#181816] text-xs font-medium cursor-pointer"
                  >
                    {filmPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{filmPlaying ? t.atelier.pauseFilm : t.atelier.playFilm}</span>
                  </button>
                )}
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
                      idx === slideIdx ? 'bg-[#181816]' : 'bg-[#D7D2C7] hover:bg-[#9C978B]'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Controls panel */}
          <div className="lg:col-span-5 bg-white border border-[#E4E0D8] p-6 space-y-5">
            {tab === 'film' && (
              <div className="space-y-4">
                <label htmlFor="atelier-video-prompt" className="block text-xs uppercase tracking-[0.14em] text-[#4F533A] font-medium">
                  {t.atelier.videoPromptLabel}
                </label>
                <textarea
                  id="atelier-video-prompt"
                  rows={3}
                  value={videoPrompt}
                  onChange={(e) => setVideoPrompt(e.target.value)}
                  placeholder={t.atelier.videoPlaceholder}
                  className="w-full p-3 bg-[#FAF9F7] border border-[#D7D2C7] text-xs outline-none focus:border-[#181816] resize-none"
                />
                <p className="text-[11px] text-[#6B675E] leading-relaxed">{t.atelier.paidNotice}</p>
                {videoError && (
                  <p role="alert" className="text-xs text-[#7B281E] bg-[#FDF4F2] border border-[#E7C6C0] p-2.5">
                    {videoError}
                  </p>
                )}
                <button
                  type="button"
                  disabled={videoLoading}
                  onClick={handleGenerateVideo}
                  className="w-full py-3 bg-[#181816] text-[#FAF9F7] disabled:opacity-60 text-xs uppercase tracking-[0.14em] font-medium flex items-center justify-center gap-2 cursor-pointer"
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
                <div className="pb-4 border-b border-[#ECE8DF] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#181816]">{t.atelier.ambientLabel}</p>
                    <p className="text-[11px] text-[#6B675E]">{t.atelier.ambientSubtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleAmbient}
                    className="shrink-0 px-3 py-1.5 border border-[#181816] text-xs font-medium cursor-pointer"
                  >
                    {ambientPlaying ? t.atelier.ambientToggleStop : t.atelier.ambientTogglePlay}
                  </button>
                </div>

                <label htmlFor="atelier-music-prompt" className="block text-xs uppercase tracking-[0.14em] text-[#4F533A] font-medium">
                  {t.atelier.musicPromptLabel}
                </label>
                <textarea
                  id="atelier-music-prompt"
                  rows={3}
                  value={musicPrompt}
                  onChange={(e) => setMusicPrompt(e.target.value)}
                  placeholder={t.atelier.musicPlaceholder}
                  className="w-full p-3 bg-[#FAF9F7] border border-[#D7D2C7] text-xs outline-none focus:border-[#181816] resize-none"
                />
                <p className="text-[11px] text-[#6B675E] leading-relaxed">{t.atelier.paidNotice}</p>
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
                  className="w-full py-3 bg-[#181816] text-[#FAF9F7] disabled:opacity-60 text-xs uppercase tracking-[0.14em] font-medium flex items-center justify-center gap-2 cursor-pointer"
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
                <label htmlFor="atelier-voice-select" className="block text-xs uppercase tracking-[0.14em] text-[#4F533A] font-medium">
                  {t.atelier.narrationPrompt}
                </label>
                <select
                  id="atelier-voice-select"
                  value={selectedOilId}
                  onChange={(e) => setSelectedOilId(e.target.value)}
                  className="w-full p-2.5 bg-[#FAF9F7] border border-[#D7D2C7] text-xs outline-none focus:border-[#181816]"
                >
                  <option value="story">{t.hero.kicker}</option>
                  {OILS.map((oil) => (
                    <option key={oil.id} value={oil.id}>
                      No. {oil.number} — {oil.name[lang]}
                    </option>
                  ))}
                </select>

                <div className="p-3 bg-[#FAF9F7] border border-[#ECE8DF] text-[11px] text-[#5C584F] leading-relaxed">
                  <div className="uppercase tracking-[0.12em] text-[10px] text-[#7D786E] mb-1">
                    {t.atelier.transcriptLabel}
                  </div>
                  {voiceTranscript}
                </div>

                {activeVoiceId === `atelier-${selectedOilId}` ? (
                  <button
                    type="button"
                    onClick={onStopVoice}
                    className="w-full py-3 border border-[#181816] text-[#181816] text-xs uppercase tracking-[0.14em] font-medium flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    {t.hero.stopAudio}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={loadingVoiceId === `atelier-${selectedOilId}`}
                    onClick={() => onPlayVoice(voiceTranscript, `atelier-${selectedOilId}`)}
                    className="w-full py-3 bg-[#181816] text-[#FAF9F7] disabled:opacity-60 text-xs uppercase tracking-[0.14em] font-medium flex items-center justify-center gap-2 cursor-pointer"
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
