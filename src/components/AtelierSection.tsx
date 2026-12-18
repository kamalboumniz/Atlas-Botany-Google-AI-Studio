import React, { useState, useEffect } from 'react';
import { Play, Pause, Volume2, Square, Music, Film, Loader2 } from 'lucide-react';
import type { Language } from '../types';
import { TRANSLATIONS } from '../data/translations';
import { MEDIA_ASSETS } from '../data/assets';
import { OILS } from '../data/oils';

interface AtelierSectionProps {
  lang: Language;
  ambientPlaying: boolean;
  onToggleAmbient: () => void;
  onPlayVoice: (text: string, id: string) => Promise<void>;
  activeVoiceId: string | null;
  loadingVoiceId: string | null;
  onStopVoice: () => void;
}

const FILM_SLIDES = [
  {
    src: MEDIA_ASSETS.hero,
    caption: '01 · AtlasBotany — High Atlas Biosphere Reserve Single-Origin Collection',
  },
  {
    src: MEDIA_ASSETS.argan,
    caption: '02 · Pure Argan Oil — Unroasted Golden-Amber First Cold Pressing',
  },
  {
    src: MEDIA_ASSETS.prickly,
    caption: '03 · Prickly Pear Seed Oil — Luminous Chartreuse Anti-Aging Elixir',
  },
  {
    src: MEDIA_ASSETS.rose,
    caption: '04 · Damask Rose Oil — Translucent Rose-Gold Valley of Roses Infusion',
  },
  {
    src: MEDIA_ASSETS.botanical,
    caption: '05 · Black Seed Oil — Deep Amber-Brown Cold-Pressed Nigella Sativa',
  },
  {
    src: MEDIA_ASSETS.blueTansy,
    caption: '06 · Blue Tansy Oil — Vivid Natural Sapphire Chamazulene Essence',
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

  // Voice studio state
  const [selectedOilId, setSelectedOilId] = useState('story');

  // AI Music generation state
  const [musicPrompt, setMusicPrompt] = useState(
    'Serene acoustic Moroccan oud and soft frame drum ambient melody at golden hour in an argan grove, calm warm luxury atmosphere.'
  );
  const [musicLoading, setMusicLoading] = useState(false);
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [musicError, setMusicError] = useState<string | null>(null);

  // AI Video generation state
  const [videoPrompt, setVideoPrompt] = useState(
    'Hyperrealistic cinematic slow-motion close-up of pure golden organic Moroccan argan oil dropping from a glass pipette onto carved pale limestone in warm morning sunlight.'
  );
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);

  useEffect(() => {
    if (!filmPlaying || videoUrl) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % FILM_SLIDES.length);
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
        const data = await res.json().catch(() => ({ error: 'Music generation failed' }));
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      const blob = await res.blob();
      if (musicUrl) URL.revokeObjectURL(musicUrl);
      setMusicUrl(URL.createObjectURL(blob));
    } catch (err) {
      setMusicError(err instanceof Error ? err.message : 'Unable to generate track.');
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
        const data = await res.json().catch(() => ({ error: 'Video generation failed' }));
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      const blob = await res.blob();
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      setVideoUrl(URL.createObjectURL(blob));
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : 'Unable to generate video.');
    } finally {
      setVideoLoading(false);
    }
  };

  const selectedOil = OILS.find((o) => o.id === selectedOilId);
  const voiceKey = `atelier-${selectedOilId}-${lang}`;
  const isSpeaking = activeVoiceId === voiceKey;
  const isVoiceLoading = loadingVoiceId === voiceKey;
  const scriptToRead = selectedOil
    ? `${selectedOil.name[lang]}. ${selectedOil.description[lang]} ${selectedOil.ritual[lang]}`
    : `${t.hero.title} ${t.cooperative.body}`;

  return (
    <section id="atelier" className="py-20 md:py-28 bg-[#F2F0EC] border-y border-[#E4E0D8]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        {/* Section Heading */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-[#DEDAD0]">
          <div className="max-w-2xl">
            <p className="text-xs tracking-wide text-[#5C5952] mb-2">{t.atelier.kicker}</p>
            <h2 className="font-display text-3xl md:text-5xl font-semibold text-[#181816] leading-tight balance-text">
              {t.atelier.heading}
            </h2>
            <p className="text-sm md:text-base text-[#4B4842] mt-3 leading-relaxed">
              {t.atelier.subtitle}
            </p>
          </div>

          {/* Interactive Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E7E3DB] self-start">
            {[
              { id: 'film' as const, label: t.atelier.tabFilm, icon: Film },
              { id: 'music' as const, label: t.atelier.tabMusic, icon: Music },
              { id: 'voice' as const, label: t.atelier.tabVoice, icon: Volume2 },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex items-center gap-2 px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === id
                    ? 'bg-[#FAF9F7] text-[#181816] shadow-xs'
                    : 'text-[#5C5952] hover:text-[#181816]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Active Panel */}
        <div className="mt-10">
          {tab === 'film' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-8 relative aspect-[16/9] overflow-hidden bg-[#181816]">
                {videoUrl ? (
                  <video
                    src={videoUrl}
                    controls
                    autoPlay
                    loop
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <>
                    {FILM_SLIDES.map((slide, idx) => (
                      <img
                        key={slide.src}
                        src={slide.src}
                        alt={slide.caption}
                        referrerPolicy="no-referrer"
                        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                          idx === slideIdx ? 'opacity-100 animate-ken-burns' : 'opacity-0'
                        }`}
                      />
                    ))}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-6 flex flex-wrap items-end justify-between gap-4 text-[#FAF9F7]">
                      <div>
                        <p className="text-xs font-mono text-[#E5DFD2]">
                          {FILM_SLIDES[slideIdx].caption}
                        </p>
                        <div className="flex items-center gap-2 mt-3">
                          {FILM_SLIDES.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              aria-label={`Slide ${idx + 1}`}
                              onClick={() => setSlideIdx(idx)}
                              className={`h-0.5 transition-all cursor-pointer ${
                                idx === slideIdx ? 'w-10 bg-[#FAF9F7]' : 'w-4 bg-[#FAF9F7]/40 hover:bg-[#FAF9F7]/75'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFilmPlaying((p) => !p)}
                        className="flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#FAF9F7]/15 hover:bg-[#FAF9F7]/25 backdrop-blur-xs border border-[#FAF9F7]/40 text-[#FAF9F7] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {filmPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span>{filmPlaying ? t.atelier.pauseFilm : t.atelier.playFilm}</span>
                      </button>
                    </div>
                  </>
                )}
              </div>

              <div className="lg:col-span-4 flex flex-col justify-between bg-[#FAF9F7] border border-[#E4E0D8] p-6">
                <div className="space-y-4">
                  <label className="block text-xs font-semibold text-[#181816]">
                    {t.atelier.videoPromptLabel}
                  </label>
                  <textarea
                    rows={4}
                    value={videoPrompt}
                    onChange={(e) => setVideoPrompt(e.target.value)}
                    placeholder={t.atelier.videoPlaceholder}
                    className="w-full p-3 text-xs bg-[#FAF9F7] border border-[#D8D3C8] text-[#181816] focus:outline-none focus:border-[#181816] leading-relaxed"
                  />
                  <button
                    type="button"
                    disabled={videoLoading}
                    onClick={handleGenerateVideo}
                    className="w-full flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold bg-[#4F533A] text-[#FAF9F7] hover:bg-[#3E422D] transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {videoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
                    <span>{videoLoading ? t.atelier.videoGenerating : t.atelier.videoButton}</span>
                  </button>
                  {videoError && (
                    <div className="p-3 text-xs text-[#8C313E] border border-[#8C313E]/30 bg-[#8C313E]/5 leading-relaxed">
                      {videoError}
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-[#5C5952] leading-relaxed mt-6 pt-4 border-t border-[#E4E0D8]">
                  {t.atelier.paidNotice}
                </p>
              </div>
            </div>
          )}

          {tab === 'music' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Instant Live Web Audio Soundscape */}
              <div className="bg-[#FAF9F7] border border-[#E4E0D8] p-8 flex flex-col justify-between gap-6">
                <div>
                  <p className="text-xs text-[#5C5952] font-mono mb-2">Live Soundscape</p>
                  <h3 className="font-display text-3xl font-semibold text-[#181816]">
                    {t.atelier.ambientLabel}
                  </h3>
                  <p className="text-sm text-[#4B4842] mt-2 leading-relaxed">
                    {t.atelier.ambientSubtitle}
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={onToggleAmbient}
                    className={`flex items-center gap-2.5 px-6 py-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                      ambientPlaying
                        ? 'bg-[#181816] text-[#FAF9F7] hover:bg-[#33322E]'
                        : 'bg-[#4F533A] text-[#FAF9F7] hover:bg-[#3E422D]'
                    }`}
                  >
                    {ambientPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>
                      {ambientPlaying ? t.atelier.ambientToggleStop : t.atelier.ambientTogglePlay}
                    </span>
                  </button>
                </div>
              </div>

              {/* Lyria 4 Custom Music Studio */}
              <div className="bg-[#FAF9F7] border border-[#E4E0D8] p-8 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <label className="block text-xs font-semibold text-[#181816]">
                    {t.atelier.musicPromptLabel}
                  </label>
                  <textarea
                    rows={3}
                    value={musicPrompt}
                    onChange={(e) => setMusicPrompt(e.target.value)}
                    placeholder={t.atelier.musicPlaceholder}
                    className="w-full p-3 text-xs bg-[#FAF9F7] border border-[#D8D3C8] text-[#181816] focus:outline-none focus:border-[#181816] leading-relaxed"
                  />
                  <button
                    type="button"
                    disabled={musicLoading}
                    onClick={handleGenerateMusic}
                    className="flex items-center justify-center gap-2 px-6 py-3 text-xs font-semibold bg-[#181816] text-[#FAF9F7] hover:bg-[#33322E] transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {musicLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Music className="w-4 h-4" />}
                    <span>{musicLoading ? t.atelier.musicGenerating : t.atelier.musicButton}</span>
                  </button>
                  {musicError && (
                    <div className="p-3 text-xs text-[#8C313E] border border-[#8C313E]/30 bg-[#8C313E]/5 leading-relaxed">
                      {musicError}
                    </div>
                  )}
                  {musicUrl && (
                    <audio controls src={musicUrl} className="w-full mt-2" />
                  )}
                </div>
                <p className="text-[11px] text-[#5C5952] leading-relaxed pt-4 border-t border-[#E4E0D8]">
                  {t.atelier.paidNotice}
                </p>
              </div>
            </div>
          )}

          {tab === 'voice' && (
            <div className="bg-[#FAF9F7] border border-[#E4E0D8] p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-4">
                <p className="text-sm text-[#4B4842] leading-relaxed">{t.atelier.narrationPrompt}</p>
                <select
                  value={selectedOilId}
                  onChange={(e) => setSelectedOilId(e.target.value)}
                  className="w-full px-4 py-3 text-xs bg-[#FAF9F7] border border-[#D8D3C8] text-[#181816] focus:outline-none focus:border-[#181816]"
                >
                  <option value="story">{t.cooperative.heading}</option>
                  {OILS.map((oil) => (
                    <option key={oil.id} value={oil.id}>
                      No. {oil.number} — {oil.name[lang]}
                    </option>
                  ))}
                </select>
                {isSpeaking ? (
                  <button
                    type="button"
                    onClick={onStopVoice}
                    className="flex items-center gap-2 px-6 py-3.5 text-xs font-semibold bg-[#181816] text-[#FAF9F7] hover:bg-[#33322E] transition-colors cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>{t.product.voiceStop}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isVoiceLoading}
                    onClick={() => onPlayVoice(scriptToRead, voiceKey)}
                    className="flex items-center gap-2 px-6 py-3.5 text-xs font-semibold bg-[#4F533A] text-[#FAF9F7] hover:bg-[#3E422D] transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {isVoiceLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                    <span>
                      {isVoiceLoading ? t.atelier.narrationGenerating : t.atelier.narrationButton}
                    </span>
                  </button>
                )}
              </div>
              <div className="lg:col-span-7 p-6 bg-[#F2F0EC] border border-[#E4E0D8]">
                <div className="text-xs font-mono text-[#5C5952] mb-2">
                  {lang.toUpperCase()} · Spoken Transcript
                </div>
                <p className="font-display text-xl text-[#181816] leading-relaxed italic">
                  “{scriptToRead}”
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
