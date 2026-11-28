"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import {
  DEFAULT_VOICE_LOCALE,
  buildSplitProposal,
  normalizeVoiceLocale,
  type VoiceLocale,
} from "../voice/split-proposal";
import {
  createInitialVoiceState,
  voiceStateReducer,
} from "../voice/voice-state";
import type { VoiceSplitProposalResponse } from "../../api/voice/split-proposal/handler";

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

function pickSpeechLang(locale: VoiceLocale): string {
  return locale === "tl" ? "fil-PH" : "en-US";
}

export function useVoiceSplitProposal(amountRaw: bigint | null) {
  const [state, dispatch] = useReducer(voiceStateReducer, undefined, () =>
    createInitialVoiceState(readPreferredLocale())
  );
  const requestIdRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const usingSpeechRef = useRef(false);

  const proposal = useMemo(
    () =>
      amountRaw !== null ? buildSplitProposal(amountRaw, state.locale) : null,
    [amountRaw, state.locale]
  );

  const stopAllPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    usingSpeechRef.current = false;
  }, []);

  const speakWithBrowserFallback = useCallback(
    (text: string, locale: VoiceLocale) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        dispatch({ type: "PLAYBACK_CHANGED", status: "idle" });
        return;
      }

      window.speechSynthesis.cancel();
      usingSpeechRef.current = true;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = pickSpeechLang(locale);
      utterance.rate = 1.0;

      utterance.onstart = () => {
        dispatch({ type: "PLAYBACK_CHANGED", status: "playing" });
      };
      utterance.onpause = () => {
        dispatch({ type: "PLAYBACK_CHANGED", status: "paused" });
      };
      utterance.onresume = () => {
        dispatch({ type: "PLAYBACK_CHANGED", status: "playing" });
      };
      utterance.onend = () => {
        usingSpeechRef.current = false;
        dispatch({ type: "PLAYBACK_CHANGED", status: "ended" });
      };
      utterance.onerror = () => {
        usingSpeechRef.current = false;
        dispatch({ type: "PLAYBACK_CHANGED", status: "idle" });
      };

      window.speechSynthesis.speak(utterance);
    },
    []
  );

  const startAudioPlayback = useCallback(
    (audioUrl: string | null, transcript: string, locale: VoiceLocale) => {
      stopAllPlayback();

      if (!audioUrl) {
        speakWithBrowserFallback(transcript, locale);
        return;
      }

      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.onplay = () => {
        dispatch({ type: "PLAYBACK_CHANGED", status: "playing" });
      };
      audio.onpause = () => {
        if (!audio.ended) {
          dispatch({ type: "PLAYBACK_CHANGED", status: "paused" });
        }
      };
      audio.onended = () => {
        dispatch({ type: "PLAYBACK_CHANGED", status: "ended" });
      };
      audio.onerror = () => {
        // If cached MP3 URL isn't populated yet, fall back to browser TTS seamlessly.
        audioRef.current = null;
        dispatch({ type: "FALLBACK_TO_SPEECH" });
        speakWithBrowserFallback(transcript, locale);
      };

      void audio.play().catch(() => {
        // Browser autoplay blocked or unsupported stream; keep paused for manual Play.
        dispatch({ type: "PLAYBACK_CHANGED", status: "paused" });
      });
    },
    [stopAllPlayback, speakWithBrowserFallback]
  );

  useEffect(() => {
    if (amountRaw === null) {
      stopAllPlayback();
      return;
    }

    const requestId = ++requestIdRef.current;
    const locale = state.locale;
    const localProposal = buildSplitProposal(amountRaw, locale);
    const controller = new AbortController();

    dispatch({ type: "FETCH_STARTED", requestId, locale });

    const loadVoice = async () => {
      try {
        const res = await fetch("/api/voice/split-proposal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            locale,
            amountRaw: amountRaw.toString(),
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(`Voice endpoint HTTP ${res.status}`);
        }

        const data = (await res.json()) as VoiceSplitProposalResponse;
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }

        dispatch({
          type: "FETCH_SUCCEEDED",
          requestId,
          locale,
          audioUrl: data.audioUrl,
          source: data.audioUrl ? data.source : "speech",
        });

        startAudioPlayback(data.audioUrl, data.transcript, locale);
      } catch {
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }
        dispatch({ type: "FETCH_FAILED", requestId });
        startAudioPlayback(null, localProposal.transcript, locale);
      }
    };

    void loadVoice();

    return () => {
      controller.abort();
      stopAllPlayback();
    };
  }, [amountRaw, state.locale, startAudioPlayback, stopAllPlayback]);

  const setLocale = useCallback(
    (nextLocale: VoiceLocale) => {
      stopAllPlayback();
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
      } catch {
        // Ignore storage errors in restricted browsing contexts.
      }
      dispatch({ type: "SET_LOCALE", locale: nextLocale });
    },
    [stopAllPlayback]
  );

  const togglePlayPause = useCallback(() => {
    if (!proposal) return;

    if (audioRef.current) {
      if (audioRef.current.paused || audioRef.current.ended) {
        if (audioRef.current.ended) {
          audioRef.current.currentTime = 0;
        }
        void audioRef.current.play().catch(() => {
          dispatch({ type: "PLAYBACK_CHANGED", status: "paused" });
        });
      } else {
        audioRef.current.pause();
      }
      return;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      if (state.playbackStatus === "playing") {
        window.speechSynthesis.pause();
        dispatch({ type: "PLAYBACK_CHANGED", status: "paused" });
        return;
      }
      if (state.playbackStatus === "paused" && usingSpeechRef.current) {
        window.speechSynthesis.resume();
        dispatch({ type: "PLAYBACK_CHANGED", status: "playing" });
        return;
      }
    }

    startAudioPlayback(state.audioUrl, proposal.transcript, state.locale);
  }, [
    proposal,
    state.audioUrl,
    state.locale,
    state.playbackStatus,
    startAudioPlayback,
  ]);

  const replay = useCallback(() => {
    if (!proposal) return;
    startAudioPlayback(state.audioUrl, proposal.transcript, state.locale);
  }, [proposal, state.audioUrl, state.locale, startAudioPlayback]);

  return {
    locale: state.locale,
    proposal,
    isLoading: state.isLoading,
    source: state.source,
    playbackStatus: state.playbackStatus,
    setLocale,
    togglePlayPause,
    replay,
  };
}
