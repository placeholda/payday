import { describe, expect, it } from "vitest";
import { createInitialVoiceState, voiceStateReducer } from "./voice-state";

describe("voiceStateReducer", () => {
  it("defaults to Tagalog (tl) and transitions through loading and playing", () => {
    let state = createInitialVoiceState();
    expect(state.locale).toBe("tl");
    expect(state.playbackStatus).toBe("idle");

    state = voiceStateReducer(state, {
      type: "FETCH_STARTED",
      requestId: 1,
      locale: "tl",
    });
    expect(state.isLoading).toBe(true);

    state = voiceStateReducer(state, {
      type: "FETCH_SUCCEEDED",
      requestId: 1,
      locale: "tl",
      audioUrl: "data:audio/mpeg;base64,TL",
      source: "live",
    });
    expect(state.isLoading).toBe(false);
    expect(state.audioUrl).toBe("data:audio/mpeg;base64,TL");
    expect(state.source).toBe("live");
  });

  it("ignores stale responses from a previous locale after a fast language toggle", () => {
    let state = createInitialVoiceState("tl");
    state = voiceStateReducer(state, {
      type: "FETCH_STARTED",
      requestId: 1,
      locale: "tl",
    });
    state = voiceStateReducer(state, {
      type: "SET_LOCALE",
      locale: "en",
    });
    state = voiceStateReducer(state, {
      type: "FETCH_STARTED",
      requestId: 2,
      locale: "en",
    });

    // Stale Tagalog response arrives late
    state = voiceStateReducer(state, {
      type: "FETCH_SUCCEEDED",
      requestId: 1,
      locale: "tl",
      audioUrl: "data:audio/mpeg;base64,STALE_TL",
      source: "live",
    });

    expect(state.locale).toBe("en");
    expect(state.audioUrl).toBeNull();
    expect(state.isLoading).toBe(true);
  });

  it("tracks play, pause, ended, and replay playback states", () => {
    let state = createInitialVoiceState("en");
    state = voiceStateReducer(state, {
      type: "PLAYBACK_CHANGED",
      status: "playing",
    });
    expect(state.playbackStatus).toBe("playing");

    state = voiceStateReducer(state, {
      type: "PLAYBACK_CHANGED",
      status: "paused",
    });
    expect(state.playbackStatus).toBe("paused");

    state = voiceStateReducer(state, {
      type: "PLAYBACK_CHANGED",
      status: "ended",
    });
    expect(state.playbackStatus).toBe("ended");
  });

  it("clears failed audioUrl and switches source to speech on FALLBACK_TO_SPEECH", () => {
    let state = createInitialVoiceState("tl");
    state = voiceStateReducer(state, {
      type: "FETCH_STARTED",
      requestId: 1,
      locale: "tl",
    });
    state = voiceStateReducer(state, {
      type: "FETCH_SUCCEEDED",
      requestId: 1,
      locale: "tl",
      audioUrl:
        "https://example.supabase.co/storage/v1/object/public/voice-cache/split-proposal-tl.mp3",
      source: "cache",
    });
    state = voiceStateReducer(state, { type: "FALLBACK_TO_SPEECH" });

    expect(state.audioUrl).toBeNull();
    expect(state.source).toBe("speech");
  });
});
