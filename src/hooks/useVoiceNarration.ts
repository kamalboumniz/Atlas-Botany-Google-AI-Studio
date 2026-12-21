import { useCallback, useEffect, useRef, useState } from 'react';
import { LANGUAGES } from '../data/translations';
import type { Language } from '../types';

const AUDIO_MUTED_KEY = 'atlasbotany_audio_muted';

export function useVoiceNarration(lang: Language) {
  const [activeVoiceId, setActiveVoiceId] = useState<string | null>(null);
  const [loadingVoiceId, setLoadingVoiceId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<{ id: string; message: string; text: string } | null>(null);
  const [audioMuted, setAudioMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUDIO_MUTED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voiceReqRef = useRef(0);

  const stopVoice = useCallback(() => {
    voiceReqRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      if (audioRef.current.src.startsWith('blob:')) {
        URL.revokeObjectURL(audioRef.current.src);
      }
      audioRef.current = null;
    }
    setActiveVoiceId(null);
    setLoadingVoiceId(null);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(AUDIO_MUTED_KEY, audioMuted ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
    if (audioMuted) {
      stopVoice();
    }
  }, [audioMuted, stopVoice]);

  useEffect(() => {
    return () => {
      voiceReqRef.current += 1;
      if (audioRef.current) {
        audioRef.current.pause();
        if (audioRef.current.src.startsWith('blob:')) {
          URL.revokeObjectURL(audioRef.current.src);
        }
        audioRef.current = null;
      }
    };
  }, []);

  const toggleAudioMuted = useCallback(() => {
    setAudioMuted((prev) => !prev);
    setVoiceError(null);
  }, []);

  const clearVoiceError = useCallback(() => {
    setVoiceError(null);
  }, []);

  const playVoice = useCallback(
    async (text: string, id: string) => {
      if (audioMuted) {
        setAudioMuted(false);
      }
      if (activeVoiceId === id) {
        stopVoice();
        return;
      }
      stopVoice();
      setVoiceError(null);
      const reqId = ++voiceReqRef.current;
      setLoadingVoiceId(id);

      try {
        const bcp47 = LANGUAGES.find((l) => l.code === lang)?.bcp47 || 'en-US';
        const res = await fetch('/api/media/voice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, language: bcp47 }),
        });
        if (reqId !== voiceReqRef.current) return;
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload?.error || 'Audio overview is currently unavailable.');
        }
        const blob = await res.blob();
        if (reqId !== voiceReqRef.current) return;
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          if (audioRef.current === audio) audioRef.current = null;
          setActiveVoiceId(null);
          URL.revokeObjectURL(url);
        };
        audio.onerror = () => {
          if (audioRef.current === audio) audioRef.current = null;
          setActiveVoiceId(null);
          setVoiceError({ id, message: 'Audio playback could not start.', text });
          URL.revokeObjectURL(url);
        };
        await audio.play();
        if (reqId !== voiceReqRef.current) {
          audio.pause();
          URL.revokeObjectURL(url);
          if (audioRef.current === audio) audioRef.current = null;
          return;
        }
        setActiveVoiceId(id);
      } catch (err) {
        if (reqId !== voiceReqRef.current) return;
        setActiveVoiceId(null);
        setVoiceError({
          id,
          message: err instanceof Error ? err.message : 'Audio overview is currently unavailable.',
          text,
        });
      } finally {
        if (reqId === voiceReqRef.current) setLoadingVoiceId(null);
      }
    },
    [activeVoiceId, audioMuted, lang, stopVoice]
  );

  const retryVoice = useCallback(() => {
    if (!voiceError) return;
    void playVoice(voiceError.text, voiceError.id);
  }, [playVoice, voiceError]);

  return {
    activeVoiceId,
    loadingVoiceId,
    voiceError,
    audioMuted,
    toggleAudioMuted,
    clearVoiceError,
    playVoice,
    stopVoice,
    retryVoice,
  };
}
