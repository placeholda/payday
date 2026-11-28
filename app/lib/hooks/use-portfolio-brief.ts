"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_PROMPT_ID,
  buildPortfolioBrief,
  type FirecrawlCitation,
  type PortfolioBalancesSummary,
  type PortfolioBriefContent,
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
  const [reloadNonce, setReloadNonce] = useState(0);
  const [citations, setCitations] = useState<FirecrawlCitation[]>([]);
  const [citationSource, setCitationSource] = useState<"live" | "cache" | null>(
    null
  );
  const [briefFromServer, setBriefFromServer] =
    useState<PortfolioBriefContent | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioSource, setAudioSource] = useState<VoiceAudioSource>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [playbackStatus, setPlaybackStatus] = useState<PlaybackStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [playbackNotice, setPlaybackNotice] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const requestIdRef = useRef(0);
  const pendingAutoPlayRef = useRef(false);

  const brief = useMemo(
    () =>
      briefFromServer ??
      buildPortfolioBrief({ locale, promptId, balances, citations }),
    [briefFromServer, locale, promptId, balances, citations]
  );

  const stopMediaElements = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.src = "";
      audioRef.current = null;
    }
  }, []);

  const stopPlayback = useCallback(() => {
    stopMediaElements();
    pendingAutoPlayRef.current = false;
    setPlaybackStatus("idle");
    setProgress(0);
  }, [stopMediaElements]);

  const playAudioUrl = useCallback(
    (url: string) => {
      stopMediaElements();
      setProgress(0);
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
        audioRef.current = null;
        setPlaybackStatus("idle");
        setPlaybackNotice(
          "Could not decode ElevenLabs audio. Click Replay to retry."
        );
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
    [stopMediaElements]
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

        setCitations(data.citations);
        setCitationSource(data.citationSource);
        setBriefFromServer({
          locale: data.locale,
          promptId: data.promptId,
          headline: data.headline,
          transcript: data.transcript,
          disclaimer: data.disclaimer,
        });
        setAudioUrl(data.audioUrl);
        setAudioSource(data.audioUrl ? data.audioSource : null);
        setFetchError(
          data.citations.length === 0
            ? "No live Firecrawl citations returned. Check FIRECRAWL_API_KEY or retry."
            : null
        );
        setIsLoading(false);

        if (pendingAutoPlayRef.current) {
          pendingAutoPlayRef.current = false;
          if (data.audioUrl) {
            playAudioUrl(data.audioUrl);
          } else {
            setPlaybackNotice(
              "ElevenLabs voice audio is unavailable right now. Check ELEVENLABS_API_KEY and retry."
            );
          }
        }
      } catch {
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }
        pendingAutoPlayRef.current = false;
        setCitations([]);
        setCitationSource(null);
        setAudioUrl(null);
        setAudioSource(null);
        setFetchError("Unable to reach live Firecrawl / ElevenLabs services.");
        setIsLoading(false);
      }
    };

    void loadBrief();

    return () => {
      controller.abort();
      stopMediaElements();
    };
  }, [
    locale,
    promptId,
    balances,
    reloadNonce,
    playAudioUrl,
    stopMediaElements,
  ]);

  const setLocale = useCallback(
    (nextLocale: VoiceLocale) => {
      if (nextLocale === locale) return;
      stopPlayback();
      setPlaybackNotice(null);
      setFetchError(null);
      setBriefFromServer(null);
      setAudioUrl(null);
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
      setFetchError(null);
      setBriefFromServer(null);
      setCitations([]);
      setAudioUrl(null);
      setIsLoading(true);
      setPromptId(nextPromptId);
    },
    [promptId, stopPlayback]
  );

  const retry = useCallback(() => {
    stopPlayback();
    setPlaybackNotice(null);
    setFetchError(null);
    setBriefFromServer(null);
    setCitations([]);
    setAudioUrl(null);
    setIsLoading(true);
    setReloadNonce((n) => n + 1);
  }, [stopPlayback]);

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

    if (audioUrl) {
      playAudioUrl(audioUrl);
      return;
    }

    if (isLoading) {
      pendingAutoPlayRef.current = true;
      setPlaybackNotice("Generating ElevenLabs voice narration...");
      return;
    }

    setPlaybackNotice(
      "ElevenLabs voice audio is not ready. Click Retry to regenerate."
    );
  }, [audioUrl, isLoading, playAudioUrl]);

  const replay = useCallback(() => {
    if (audioUrl) {
      playAudioUrl(audioUrl);
      return;
    }
    pendingAutoPlayRef.current = true;
    retry();
  }, [audioUrl, playAudioUrl, retry]);

  return {
    locale,
    promptId,
    brief,
    citations,
    citationSource,
    audioSource,
    isLoading,
    fetchError,
    playbackStatus,
    progress,
    playbackNotice,
    setLocale,
    selectPrompt,
    togglePlayPause,
    replay,
    retry,
  };
}
