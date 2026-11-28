import { DEFAULT_VOICE_LOCALE, type VoiceLocale } from "./split-proposal";

export type PlaybackStatus = "idle" | "playing" | "paused" | "ended";

export type VoiceAudioSource = "live" | "cache" | "speech" | null;

export type VoiceState = {
  locale: VoiceLocale;
  activeRequestId: number;
  isLoading: boolean;
  audioUrl: string | null;
  source: VoiceAudioSource;
  playbackStatus: PlaybackStatus;
};

export type VoiceStateEvent =
  | { type: "SET_LOCALE"; locale: VoiceLocale }
  | { type: "FETCH_STARTED"; requestId: number; locale: VoiceLocale }
  | {
      type: "FETCH_SUCCEEDED";
      requestId: number;
      locale: VoiceLocale;
      audioUrl: string | null;
      source: VoiceAudioSource;
    }
  | { type: "FETCH_FAILED"; requestId: number }
  | { type: "FALLBACK_TO_SPEECH" }
  | { type: "PLAYBACK_CHANGED"; status: PlaybackStatus };

export function createInitialVoiceState(
  locale: VoiceLocale = DEFAULT_VOICE_LOCALE
): VoiceState {
  return {
    locale,
    activeRequestId: 0,
    isLoading: false,
    audioUrl: null,
    source: null,
    playbackStatus: "idle",
  };
}

export function voiceStateReducer(
  state: VoiceState,
  event: VoiceStateEvent
): VoiceState {
  switch (event.type) {
    case "SET_LOCALE":
      if (event.locale === state.locale) return state;
      return {
        ...state,
        locale: event.locale,
        audioUrl: null,
        source: null,
        playbackStatus: "idle",
      };

    case "FETCH_STARTED":
      return {
        ...state,
        locale: event.locale,
        activeRequestId: event.requestId,
        isLoading: true,
        audioUrl: null,
        source: null,
        playbackStatus: "idle",
      };

    case "FETCH_SUCCEEDED":
      if (
        event.requestId !== state.activeRequestId ||
        event.locale !== state.locale
      ) {
        return state;
      }
      return {
        ...state,
        isLoading: false,
        audioUrl: event.audioUrl,
        source: event.source,
      };

    case "FETCH_FAILED":
      if (event.requestId !== state.activeRequestId) {
        return state;
      }
      return {
        ...state,
        isLoading: false,
        audioUrl: null,
        source: "speech",
      };

    case "FALLBACK_TO_SPEECH":
      return {
        ...state,
        audioUrl: null,
        source: "speech",
      };

    case "PLAYBACK_CHANGED":
      return {
        ...state,
        playbackStatus: event.status,
      };
  }
}
