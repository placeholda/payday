"use client";

import { useMemo } from "react";
import {
  PRESET_PROMPTS,
  type FirecrawlCitation,
} from "../lib/portfolio/market-brief";
import { usePortfolioBrief } from "../lib/hooks/use-portfolio-brief";
import { formatCurrencyDisplay } from "../lib/cashout/pollar-cashout";
import { formatTokenAmount } from "../lib/salary/spl-token";
import type { VoiceAudioSource } from "../lib/voice/voice-state";

type MultimodalPortfolioOverviewProps = {
  mtbillBalanceRaw: bigint | null;
  mspyBalanceRaw: bigint | null;
  totalCashOutUsdc: string;
  totalCashOutPhp: string;
};

const WAVEFORM_BARS = [35, 65, 90, 50, 80, 100, 60, 85, 45, 75, 95, 55, 70, 40];

function formatAudioSourceLabel(source: VoiceAudioSource): string {
  if (source === "live") return "Live ElevenLabs";
  if (source === "cache") return "Cache-Aside ElevenLabs";
  return "Waiting for ElevenLabs";
}

function formatPublishedTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Live";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function CitationCard({ citation }: { citation: FirecrawlCitation }) {
  return (
    <a
      href={citation.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col justify-between rounded-xl border border-border-low bg-cream/40 p-4 transition hover:border-foreground/30 hover:bg-cream/70"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground/80">
            <span className="rounded bg-foreground/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold">
              {citation.assetTag}
            </span>
            {citation.domain}
          </span>
          <time dateTime={citation.publishedAt}>
            {formatPublishedTimestamp(citation.publishedAt)}
          </time>
        </div>

        <h4 className="mt-2 text-sm font-semibold leading-snug text-foreground group-hover:underline">
          {citation.headline}
        </h4>

        {citation.summary && (
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            {citation.summary}
          </p>
        )}
      </div>

      <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
        Read source on {citation.domain} ↗
      </span>
    </a>
  );
}

export function MultimodalPortfolioOverview({
  mtbillBalanceRaw,
  mspyBalanceRaw,
  totalCashOutUsdc,
  totalCashOutPhp,
}: MultimodalPortfolioOverviewProps) {
  const mtbillFormatted =
    mtbillBalanceRaw != null ? formatTokenAmount(mtbillBalanceRaw) : "0";
  const mspyFormatted =
    mspyBalanceRaw != null ? formatTokenAmount(mspyBalanceRaw) : "0";
  const cashOutUsdcFormatted = formatCurrencyDisplay(totalCashOutUsdc);
  const cashOutPhpFormatted = formatCurrencyDisplay(totalCashOutPhp);

  const balances = useMemo(
    () => ({
      mtbill: mtbillFormatted,
      mspy: mspyFormatted,
      cashOutUsdc: cashOutUsdcFormatted,
    }),
    [mtbillFormatted, mspyFormatted, cashOutUsdcFormatted]
  );

  const {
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
  } = usePortfolioBrief(balances);

  const isPlaying = playbackStatus === "playing";

  return (
    <section
      aria-labelledby="portfolio-overview-heading"
      className="rounded-2xl border border-border-low bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Portfolio Intelligence
          </p>
          <h2
            id="portfolio-overview-heading"
            className="mt-1 text-xl font-bold tracking-tight sm:text-2xl"
          >
            Multimodal Portfolio Overview
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="https://elevenlabs.io"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
          >
            Voice by ElevenLabs ↗
          </a>
          <a
            href={citations[0]?.url ?? "https://firecrawl.dev"}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-[11px] font-semibold text-orange-700 transition hover:bg-orange-500/20 dark:text-orange-300"
          >
            Live Web Context Powered by Firecrawl ↗
          </a>
        </div>
      </div>

      {/* Real-time 3-tier Portfolio Balances */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border-low bg-cream/50 px-4 py-3">
          <p className="text-[11px] font-medium text-muted">
            Protected Savings (mTBILL)
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {mtbillBalanceRaw != null ? mtbillFormatted : "\u2014"}
            <span className="ml-1.5 text-xs font-normal text-muted">
              mTBILL
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-muted">
            20% split · Short-term US Treasury yield
          </p>
        </div>

        <div className="rounded-xl border border-border-low bg-cream/50 px-4 py-3">
          <p className="text-[11px] font-medium text-muted">
            Micro-Investing (mSPY)
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {mspyBalanceRaw != null ? mspyFormatted : "\u2014"}
            <span className="ml-1.5 text-xs font-normal text-muted">mSPY</span>
          </p>
          <p className="mt-0.5 text-[11px] text-muted">
            10% split · Tokenized S&amp;P 500 index
          </p>
        </div>

        <div className="rounded-xl border border-border-low bg-cream/50 px-4 py-3">
          <p className="text-[11px] font-medium text-muted">
            Cumulative Cash-Out
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
            ${cashOutUsdcFormatted}
            <span className="ml-1.5 text-xs font-normal text-muted">USDC</span>
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
            ₱{cashOutPhpFormatted} PHP · Settled via Pollar
          </p>
        </div>
      </div>

      {/* Preset Conversational Prompt Chips */}
      <div className="mt-5">
        <p className="text-xs font-medium text-muted">Ask your daily brief</p>
        <div
          className="mt-2 flex flex-wrap gap-2"
          role="group"
          aria-label="Preset portfolio questions"
        >
          {PRESET_PROMPTS.map((chip) => {
            const isActive = chip.id === promptId;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => selectPrompt(chip.id)}
                aria-pressed={isActive}
                className={`min-h-9 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  isActive
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-cream/40 text-foreground/80 hover:bg-cream hover:text-foreground"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ElevenLabs Multimodal Daily Brief Audio Player */}
      <div className="mt-4 rounded-xl border border-border bg-cream/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">{brief.headline}</h3>
            <span className="text-[11px] text-muted">
              ·{" "}
              {isLoading
                ? "Fetching live brief..."
                : formatAudioSourceLabel(audioSource)}
            </span>
          </div>

          <div
            className="inline-flex rounded-lg border border-border bg-card p-0.5"
            role="group"
            aria-label="Daily brief language"
          >
            <button
              type="button"
              onClick={() => setLocale("tl")}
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
              onClick={() => setLocale("en")}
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

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={togglePlayPause}
            className="min-h-10 cursor-pointer rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
          >
            {isPlaying
              ? "Pause Daily Brief"
              : isLoading
                ? "Loading Daily Brief..."
                : "Listen to Daily Brief"}
          </button>

          <button
            type="button"
            onClick={replay}
            className="min-h-10 cursor-pointer rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground/80 transition hover:bg-cream hover:text-foreground"
          >
            Replay
          </button>

          <div
            className="flex h-8 min-w-[140px] flex-1 items-center gap-1 px-1"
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
          {brief.transcript}
        </p>

        <p className="mt-2 text-[11px] text-muted">{brief.disclaimer}</p>
      </div>

      {/* Structured Firecrawl Citation Cards */}
      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">Sourced Market Citations</h3>
            <a
              href={citations[0]?.url ?? "https://firecrawl.dev"}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-full border border-orange-500/30 bg-orange-500/10 px-2 py-0.5 text-[10px] font-semibold text-orange-700 transition hover:bg-orange-500/20 dark:text-orange-300"
            >
              Live Web Context Powered by Firecrawl ↗
            </a>
          </div>
          <span className="text-[11px] text-muted">
            {isLoading
              ? "Scraping live web sources..."
              : citationSource === "live"
                ? "Live Firecrawl scrape"
                : citationSource === "cache"
                  ? "Cached Firecrawl scrape"
                  : "Unavailable"}
          </span>
        </div>

        {isLoading && citations.length === 0 ? (
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-36 animate-pulse rounded-xl border border-border-low bg-cream/40 p-4"
              />
            ))}
          </div>
        ) : citations.length > 0 ? (
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            {citations.map((citation) => (
              <CitationCard key={citation.id} citation={citation} />
            ))}
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-low bg-cream/40 p-4 text-xs text-muted">
            <p>
              {fetchError ??
                "No live Firecrawl citations available for this topic yet."}
            </p>
            <button
              type="button"
              onClick={retry}
              className="cursor-pointer rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-cream"
            >
              Retry Live Fetch
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
