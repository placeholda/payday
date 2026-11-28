"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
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

function getLocalFallbackAudioUrl(locale: VoiceLocale): string {
  return `/audio/split-proposal-${locale}.mp3`;
}

export function useVoiceSplitProposal(amountRaw: bigint | null) {
  const [state, dispatch] = useReducer(voiceStateReducer, undefined, () =>
    createInitialVoiceState(readPreferredLocale())
  );
  const [progress, setProgress] = useState(0);
  const [playbackNotice, setPlaybackNotice] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const proposal = useMemo(
    () =>
      amountRaw !== null ? buildSplitProposal(amountRaw, state.locale) : null,
    [amountRaw, state.locale]
  );

  const stopAudioElement = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.src = "";
      audioRef.current = null;
    }
  }, []);

  const startAudioPlayback = useCallback(
    (initialUrl: string, locale: VoiceLocale, initialAllowRetry = true) => {
      const playUrl = (audioUrl: string, allowLocalRetry: boolean) => {
        stopAudioElement();
        setProgress(0);
        setPlaybackNotice(null);

        const audio = new Audio(audioUrl);
        audio.preload = "auto";
        audioRef.current = audio;

        audio.onplay = () => {
          setPlaybackNotice(null);
          dispatch({ type: "PLAYBACK_CHANGED", status: "playing" });
        };
        audio.onpause = () => {
          if (!audio.ended) {
            dispatch({ type: "PLAYBACK_CHANGED", status: "paused" });
          }
        };
        audio.ontimeupdate = () => {
          if (audio.duration > 0 && Number.isFinite(audio.duration)) {
            setProgress(Math.min(1, audio.currentTime / audio.duration));
          }
        };
        audio.onended = () => {
          setProgress(1);
          dispatch({ type: "PLAYBACK_CHANGED", status: "ended" });
        };
        audio.onerror = () => {
          const localUrl = getLocalFallbackAudioUrl(locale);
          if (allowLocalRetry && audioUrl !== localUrl) {
            playUrl(localUrl, false);
            return;
          }
          audioRef.current = null;
          dispatch({ type: "PLAYBACK_CHANGED", status: "idle" });
          setPlaybackNotice(
            "Audio playback could not load. Click Replay to try again."
          );
        };

        void audio.play().catch((err: unknown) => {
          const isAutoplayBlocked =
            err instanceof DOMException && err.name === "NotAllowedError";
          dispatch({ type: "PLAYBACK_CHANGED", status: "paused" });
          setPlaybackNotice(
            isAutoplayBlocked
              ? "Browser blocked autoplay \u2014 click Play to listen."
              : "Click Play to start voice narration."
          );
        });
      };

      playUrl(initialUrl, initialAllowRetry);
    },
    [stopAudioElement]
  );

  useEffect(() => {
    if (amountRaw === null) {
      stopAudioElement();
      return;
    }

    const requestId = ++requestIdRef.current;
    const locale = state.locale;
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

        const resolvedUrl = data.audioUrl || getLocalFallbackAudioUrl(locale);
        dispatch({
          type: "FETCH_SUCCEEDED",
          requestId,
          locale,
          audioUrl: resolvedUrl,
          source: data.source,
        });

        startAudioPlayback(resolvedUrl, locale);
      } catch {
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }
        const localUrl = getLocalFallbackAudioUrl(locale);
        dispatch({
          type: "FETCH_SUCCEEDED",
          requestId,
          locale,
          audioUrl: localUrl,
          source: "cache",
        });
        startAudioPlayback(localUrl, locale, false);
      }
    };

    void loadVoice();

    return () => {
      controller.abort();
      stopAudioElement();
    };
  }, [amountRaw, state.locale, startAudioPlayback, stopAudioElement]);

  const setLocale = useCallback(
    (nextLocale: VoiceLocale) => {
      stopAudioElement();
      setProgress(0);
      setPlaybackNotice(null);
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
      } catch {
        // Ignore storage errors in restricted browsing contexts.
      }
      dispatch({ type: "SET_LOCALE", locale: nextLocale });
    },
    [stopAudioElement]
  );

  const togglePlayPause = useCallback(() => {
    if (!proposal) return;

    const currentAudio = audioRef.current;
    if (currentAudio) {
      if (currentAudio.paused || currentAudio.ended) {
        if (currentAudio.ended) {
          currentAudio.currentTime = 0;
          setProgress(0);
        }
        setPlaybackNotice(null);
        void currentAudio.play().catch(() => {
          dispatch({ type: "PLAYBACK_CHANGED", status: "paused" });
          setPlaybackNotice("Unable to start audio playback in this browser.");
        });
      } else {
        currentAudio.pause();
      }
      return;
    }

    const url = state.audioUrl || getLocalFallbackAudioUrl(state.locale);
    startAudioPlayback(url, state.locale);
  }, [proposal, state.audioUrl, state.locale, startAudioPlayback]);

  const replay = useCallback(() => {
    if (!proposal) return;

    const currentAudio = audioRef.current;
    if (currentAudio) {
      currentAudio.currentTime = 0;
      setProgress(0);
      setPlaybackNotice(null);
      void currentAudio.play().catch(() => {
        dispatch({ type: "PLAYBACK_CHANGED", status: "paused" });
        setPlaybackNotice("Unable to replay audio in this browser.");
      });
      return;
    }

    const url = state.audioUrl || getLocalFallbackAudioUrl(state.locale);
    startAudioPlayback(url, state.locale);
  }, [proposal, state.audioUrl, state.locale, startAudioPlayback]);

  return {
    locale: state.locale,
    proposal,
    isLoading: state.isLoading,
    source: state.source,
    playbackStatus: state.playbackStatus,
    progress,
    playbackNotice,
    setLocale,
    togglePlayPause,
    replay,
  };
}
