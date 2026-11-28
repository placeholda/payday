"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_PROMPT_ID,
  buildPortfolioBrief,
  getCachedFirecrawlCitations,
  type FirecrawlCitation,
  type PortfolioBalancesSummary,
  type PresetPromptId,
} from "../portfolio/market-brief";
import {
  DEFAULT_VOICE_LOCALE,
  normalizeVoiceLocale,
  type VoiceLocale,
} from "../voice/split-proposal";
import type { PlaybackStatus, VoiceAudioSource } from "../voice/voice-state";
import type { PortfolioBriefResponse } from "../../api/portfolio/brief/handler";

const LOCALE_STORAGE_KEY = "payday.voiceLocale";

function readPreferredLocale(): VoiceLocale {
  if (typeof window === "undefined") return DEFAULT_VOICE_LOCALE;
  try {
    return normalizeVoiceLocale(
      window.localStorage.getItem(LOCALE_STORAGE_KEY)
    );
  } catch {
    return DEFAULT_VOICE_LOCALE;
  }
}

export function usePortfolioBrief(balances: PortfolioBalancesSummary) {
  const [locale, setLocaleState] = useState<VoiceLocale>(readPreferredLocale);
  const [promptId, setPromptId] = useState<PresetPromptId>(DEFAULT_PROMPT_ID);
  const [citations, setCitations] = useState<FirecrawlCitation[]>(() =>
    getCachedFirecrawlCitations(DEFAULT_PROMPT_ID)
  );
  const [citationSource, setCitationSource] = useState<"live" | "cache">(
    "cache"
  );
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioSource, setAudioSource] = useState<VoiceAudioSource>("cache");
  const [isLoading, setIsLoading] = useState(false);
  const [playbackStatus, setPlaybackStatus] = useState<PlaybackStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [playbackNotice, setPlaybackNotice] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speechTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const requestIdRef = useRef(0);

  const brief = useMemo(
    () => buildPortfolioBrief({ locale, promptId, balances }),
    [locale, promptId, balances]
  );

  const stopMediaElements = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.src = "";
      audioRef.current = null;
    }
    if (speechTimerRef.current) {
      clearInterval(speechTimerRef.current);
      speechTimerRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const stopPlayback = useCallback(() => {
    stopMediaElements();
    setPlaybackStatus("idle");
    setProgress(0);
  }, [stopMediaElements]);

  const speakWithBrowserFallback = useCallback(
    (transcript: string, targetLocale: VoiceLocale) => {
      stopPlayback();
      setAudioSource("speech");
      setPlaybackNotice(null);

      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setPlaybackNotice(
          "Audio playback is unavailable in this browser. Read the transcript below."
        );
        return;
      }

      const utterance = new SpeechSynthesisUtterance(transcript);
      utterance.lang = targetLocale === "tl" ? "fil-PH" : "en-US";
      utterance.rate = 0.98;

      const estimatedMs = Math.max(8_000, transcript.length * 60);
      const startedAt = Date.now();

      utterance.onstart = () => {
        setPlaybackStatus("playing");
        speechTimerRef.current = setInterval(() => {
          const elapsed = Date.now() - startedAt;
          setProgress(Math.min(0.95, elapsed / estimatedMs));
        }, 180);
      };

      utterance.onend = () => {
        if (speechTimerRef.current) {
          clearInterval(speechTimerRef.current);
          speechTimerRef.current = null;
        }
        setProgress(1);
        setPlaybackStatus("ended");
      };

      utterance.onerror = () => {
        if (speechTimerRef.current) {
          clearInterval(speechTimerRef.current);
          speechTimerRef.current = null;
        }
        setPlaybackStatus("idle");
        setPlaybackNotice(
          "Voice narration interrupted. Click Listen to retry."
        );
      };

      window.speechSynthesis.speak(utterance);
    },
    [stopPlayback]
  );

  const playAudioUrl = useCallback(
    (url: string, transcript: string, targetLocale: VoiceLocale) => {
      stopPlayback();
      setPlaybackNotice(null);

      const audio = new Audio(url);
      audio.preload = "auto";
      audioRef.current = audio;

      audio.onplay = () => {
        setPlaybackNotice(null);
        setPlaybackStatus("playing");
      };
      audio.onpause = () => {
        if (!audio.ended) {
          setPlaybackStatus("paused");
        }
      };
      audio.ontimeupdate = () => {
        if (audio.duration > 0 && Number.isFinite(audio.duration)) {
          setProgress(Math.min(1, audio.currentTime / audio.duration));
        }
      };
      audio.onended = () => {
        setProgress(1);
        setPlaybackStatus("ended");
      };
      audio.onerror = () => {
        speakWithBrowserFallback(transcript, targetLocale);
      };

      void audio.play().catch((err: unknown) => {
        const isAutoplayBlocked =
          err instanceof DOMException && err.name === "NotAllowedError";
        setPlaybackStatus("paused");
        setPlaybackNotice(
          isAutoplayBlocked
            ? "Browser blocked autoplay — click Listen to Daily Brief."
            : "Click Listen to Daily Brief to start playback."
        );
      });
    },
    [stopPlayback, speakWithBrowserFallback]
  );

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    const controller = new AbortController();

    const loadBrief = async () => {
      try {
        const res = await fetch("/api/portfolio/brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            locale,
            promptId,
            balances,
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(`Portfolio brief HTTP ${res.status}`);
        }

        const data = (await res.json()) as PortfolioBriefResponse;
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }

        if (data.citations.length > 0) {
          setCitations(data.citations);
        }
        setCitationSource(data.citationSource);
        setAudioUrl(data.audioUrl);
        setAudioSource(data.audioUrl ? data.audioSource : "speech");
        setIsLoading(false);
      } catch {
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }
        setCitations(getCachedFirecrawlCitations(promptId));
        setCitationSource("cache");
        setAudioUrl(null);
        setAudioSource("speech");
        setIsLoading(false);
      }
    };

    void loadBrief();

    return () => {
      controller.abort();
      stopMediaElements();
    };
  }, [locale, promptId, balances, stopMediaElements]);

  const setLocale = useCallback(
    (nextLocale: VoiceLocale) => {
      if (nextLocale === locale) return;
      stopPlayback();
      setPlaybackNotice(null);
      setIsLoading(true);
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
      } catch {
        // Ignore storage errors in restricted browsing contexts.
      }
      setLocaleState(nextLocale);
    },
    [locale, stopPlayback]
  );

  const selectPrompt = useCallback(
    (nextPromptId: PresetPromptId) => {
      if (nextPromptId === promptId) return;
      stopPlayback();
      setPlaybackNotice(null);
      setIsLoading(true);
      setCitations(getCachedFirecrawlCitations(nextPromptId));
      setPromptId(nextPromptId);
    },
    [promptId, stopPlayback]
  );

  const togglePlayPause = useCallback(() => {
    const currentAudio = audioRef.current;
    if (currentAudio) {
      if (currentAudio.paused || currentAudio.ended) {
        if (currentAudio.ended) {
          currentAudio.currentTime = 0;
          setProgress(0);
        }
        setPlaybackNotice(null);
        void currentAudio.play().catch(() => {
          setPlaybackStatus("paused");
          setPlaybackNotice("Unable to start audio playback in this browser.");
        });
      } else {
        currentAudio.pause();
      }
      return;
    }

    if (playbackStatus === "playing") {
      stopPlayback();
      return;
    }

    if (audioUrl) {
      playAudioUrl(audioUrl, brief.transcript, locale);
    } else {
      speakWithBrowserFallback(brief.transcript, locale);
    }
  }, [
    audioUrl,
    brief.transcript,
    locale,
    playbackStatus,
    playAudioUrl,
    speakWithBrowserFallback,
    stopPlayback,
  ]);

  const replay = useCallback(() => {
    if (audioUrl) {
      playAudioUrl(audioUrl, brief.transcript, locale);
    } else {
      speakWithBrowserFallback(brief.transcript, locale);
    }
  }, [
    audioUrl,
    brief.transcript,
    locale,
    playAudioUrl,
    speakWithBrowserFallback,
  ]);

  return {
    locale,
    promptId,
    brief,
    citations,
    citationSource,
    audioSource,
    isLoading,
    playbackStatus,
    progress,
    playbackNotice,
    setLocale,
    selectPrompt,
    togglePlayPause,
    replay,
  };
}
