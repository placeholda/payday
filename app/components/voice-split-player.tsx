"use client";

import type { SplitProposal, VoiceLocale } from "../lib/voice/split-proposal";
import type {
  PlaybackStatus,
  VoiceAudioSource,
} from "../lib/voice/voice-state";

type VoiceSplitPlayerProps = {
  locale: VoiceLocale;
  proposal: SplitProposal;
  isLoading: boolean;
  source: VoiceAudioSource;
  playbackStatus: PlaybackStatus;
  progress: number;
  playbackNotice: string | null;
  onLocaleChange: (locale: VoiceLocale) => void;
  onTogglePlayPause: () => void;
  onReplay: () => void;
};

const WAVEFORM_BARS = [35, 65, 90, 50, 80, 100, 60, 85, 45, 75, 95, 55, 70, 40];

function formatSourceLabel(source: VoiceAudioSource): string {
  if (source === "live") return "Live ElevenLabs";
  if (source === "cache") return "Cache-Aside Audio";
  if (source === "speech") return "Instant Fallback Voice";
  return "Preparing audio...";
}

export function VoiceSplitPlayer({
  locale,
  proposal,
  isLoading,
  source,
  playbackStatus,
  progress,
  playbackNotice,
  onLocaleChange,
  onTogglePlayPause,
  onReplay,
}: VoiceSplitPlayerProps) {
  const isPlaying = playbackStatus === "playing";

  return (
    <div className="mt-5 rounded-xl border border-border bg-cream/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            Voice by ElevenLabs
          </span>
          <span className="text-[11px] text-muted">
            {isLoading ? "Loading voice..." : formatSourceLabel(source)}
          </span>
        </div>

        <div
          className="inline-flex rounded-lg border border-border bg-card p-0.5"
          role="group"
          aria-label="Voice language"
        >
          <button
            type="button"
            onClick={() => onLocaleChange("tl")}
            aria-pressed={locale === "tl"}
            className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition ${
              locale === "tl"
                ? "bg-primary text-primary-foreground"
                : "text-muted hover:text-foreground"
            }`}
          >
            Tagalog
          </button>
          <button
            type="button"
            onClick={() => onLocaleChange("en")}
            aria-pressed={locale === "en"}
            className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition ${
              locale === "en"
                ? "bg-primary text-primary-foreground"
                : "text-muted hover:text-foreground"
            }`}
          >
            English
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={onTogglePlayPause}
          className="min-h-9 cursor-pointer rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
        >
          {isPlaying ? "Pause" : playbackStatus === "ended" ? "Play" : "Play"}
        </button>

        <button
          type="button"
          onClick={onReplay}
          className="min-h-9 cursor-pointer rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground/80 transition hover:bg-cream hover:text-foreground"
        >
          Replay
        </button>

        <div
          className="flex h-8 flex-1 items-center gap-1 px-1"
          aria-hidden="true"
        >
          {WAVEFORM_BARS.map((height, idx) => {
            const barFraction = (idx + 1) / WAVEFORM_BARS.length;
            const isFilled = progress >= barFraction;
            return (
              <span
                key={idx}
                style={{
                  height: isPlaying
                    ? `${height}%`
                    : isFilled
                      ? `${Math.max(35, Math.round(height * 0.6))}%`
                      : "28%",
                  animationDelay: `${idx * 75}ms`,
                }}
                className={`flex-1 rounded-full transition-all duration-300 ${
                  isPlaying
                    ? isFilled
                      ? "animate-pulse bg-emerald-500"
                      : "animate-pulse bg-emerald-500/45"
                    : isFilled
                      ? "bg-emerald-500/70"
                      : "bg-foreground/20"
                }`}
              />
            );
          })}
        </div>
      </div>

      {playbackNotice && (
        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
          {playbackNotice}
        </p>
      )}

      <p className="mt-3 text-xs leading-relaxed text-foreground/85">
        {proposal.transcript}
      </p>

      <p className="mt-2 text-[11px] text-muted">{proposal.disclaimer}</p>
    </div>
  );
}
