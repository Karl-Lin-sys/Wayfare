import { useMemo } from "react";
import {
  AlertCircle,
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Check,
} from "lucide-react";
import { PLAYBACK_SPEEDS, type BriefingChapter, type BriefingItem } from "../types";
import {
  calculateAdjustedDuration,
  formatCompactDuration,
  formatSpeedLabel,
  formatTime,
  generateWaveformBars,
} from "../utils/briefing";
import { CoverArt } from "./CoverArt";

interface NowPlayingPanelProps {
  item: BriefingItem | null;
  chapters: BriefingChapter[];
  isPlaying: boolean;
  currentTime: number;
  speed: number;
  volume: number;
  isMuted: boolean;
  canPrev: boolean;
  canNext: boolean;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onSkipBy: (deltaSeconds: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onChangeSpeed: (speed: number) => void;
  onChangeVolume: (volume: number) => void;
  onToggleMute: () => void;
  onDownloadWav: () => void;
  onRetryGenerate: () => void;
  onToggleComplete: () => void;
  onOpenComposer: () => void;
}

export function NowPlayingPanel({
  item,
  chapters,
  isPlaying,
  currentTime,
  speed,
  volume,
  isMuted,
  canPrev,
  canNext,
  onTogglePlay,
  onSeek,
  onSkipBy,
  onPrev,
  onNext,
  onChangeSpeed,
  onChangeVolume,
  onToggleMute,
  onDownloadWav,
  onRetryGenerate,
  onToggleComplete,
  onOpenComposer,
}: NowPlayingPanelProps) {
  const waveform = useMemo(
    () => (item ? generateWaveformBars(item.id, 68) : []),
    [item?.id],
  );

  if (!item) {
    return (
      <section
        aria-label="Audio player"
        className="bg-white border border-[#E2E6EE] rounded-2xl p-8 md:p-10 text-center"
      >
        <h1 className="font-display text-2xl md:text-3xl font-medium text-[#12151C] tracking-tight mb-3">
          Your commute shelf is empty
        </h1>
        <p className="text-sm md:text-[15px] text-[#525A6B] max-w-md mx-auto mb-6 leading-relaxed">
          Paste a long-form article, essay, or research note to build a narrated briefing playlist with adjustable playback speeds.
        </p>
        <button
          type="button"
          onClick={onOpenComposer}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer"
        >
          Add your first article
        </button>
      </section>
    );
  }

  const effectiveDuration = Math.max(1, item.durationSec);
  const clampedTime = Math.min(Math.max(0, currentTime), effectiveDuration);
  const progressRatio = clampedTime / effectiveDuration;
  const remainingAdjusted = calculateAdjustedDuration(effectiveDuration - clampedTime, speed);
  const totalAdjusted = calculateAdjustedDuration(effectiveDuration, speed);

  const voiceLabel =
    item.format === "dialogue"
      ? `${item.voice} & ${item.secondaryVoice ?? "Kore"}`
      : item.voice;

  return (
    <section
      aria-label="Now playing briefing"
      className="bg-white border border-[#E2E6EE] rounded-2xl p-5 sm:p-7"
    >
      {/* Top editorial block */}
      <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-start">
        <div className="w-24 h-24 sm:w-32 sm:h-32 shrink-0 rounded-xl overflow-hidden border border-[#E2E6EE]">
          <CoverArt
            src={item.coverUrl}
            alt={`Cover artwork for ${item.title}`}
            title={item.title}
            className="w-full h-full"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#687082] mb-2">
            <span>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span>{item.format === "dialogue" ? "Two-host dialogue" : "Single narrator"}</span>
            <span aria-hidden="true">·</span>
            <span>{voiceLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {formatCompactDuration(totalAdjusted)} at {formatSpeedLabel(speed)}
            </span>
          </div>

          <h1
            className="font-display text-2xl sm:text-[30px] leading-[1.18] font-medium text-[#12151C] tracking-[-0.02em] mb-2"
            style={{ textWrap: "balance" }}
          >
            {item.title}
          </h1>

          <p className="text-sm text-[#525A6B] leading-relaxed max-w-[60ch]">
            {item.summary}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#525A6B]">
            <span>
              {item.isGenerating
                ? item.generationStage || "Synthesizing audio…"
                : item.hasAudio
                  ? "Audio ready"
                  : "Script ready — press Play to generate audio"}
            </span>
            <button
              type="button"
              onClick={onToggleComplete}
              className="inline-flex items-center gap-1 text-[#4D5566] hover:text-[#12151C] font-medium cursor-pointer transition-colors"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{item.completed ? "Mark unplayed" : "Mark listened"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline error message if synthesis failed */}
      {item.errorMessage ? (
        <div
          role="alert"
          className="mt-5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-sm text-[#991B1B]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{item.errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onRetryGenerate}
            className="px-3 py-1.5 text-xs font-medium text-[#991B1B] bg-white border border-[#FCA5A5] rounded-lg hover:bg-[#FEE2E2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Retry audio
          </button>
        </div>
      ) : null}

      {/* Waveform scrubber */}
      <div className="mt-6">
        <div className="relative h-14 flex items-end gap-[3px] select-none">
          {waveform.map((height, idx) => {
            const barPos = (idx + 0.5) / waveform.length;
            const isPlayed = barPos <= progressRatio;
            return (
              <div
                key={idx}
                aria-hidden="true"
                className={`flex-1 rounded-full transition-colors duration-150 ${
                  isPlayed ? "bg-[#1D4ED8]" : "bg-[#DCE1EB]"
                }`}
                style={{ height: `${height}%` }}
              />
            );
          })}

          {/* Subtle chapter ticks along the base */}
          {chapters.length > 1
            ? chapters.slice(1).map((ch) => (
                <div
                  key={ch.index}
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 w-[1px] h-full bg-[#12151C]/15"
                  style={{ left: `${(ch.startSec / effectiveDuration) * 100}%` }}
                />
              ))
            : null}

          <input
            type="range"
            min={0}
            max={effectiveDuration}
            step={0.5}
            value={clampedTime}
            aria-label="Seek briefing timeline"
            onChange={(e) => onSeek(Number(e.target.value))}
            className="wayfare-slider absolute inset-0 w-full h-full opacity-0 hover:opacity-100 focus-visible:opacity-100 z-10"
          />
        </div>

        <div className="mt-2 flex items-center justify-between text-xs font-mono tabular-nums text-[#525A6B]">
          <span>{formatTime(clampedTime)}</span>
          <span className="text-[#687082]">
            {formatCompactDuration(remainingAdjusted)} left at {formatSpeedLabel(speed)}
          </span>
          <span>{formatTime(effectiveDuration)}</span>
        </div>
      </div>

      {/* Transport & Speed Controls */}
      <div className="mt-6 pt-5 border-t border-[#EFF1F5] space-y-4">
        {/* Row 1: Primary transport + right-aligned volume & download */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center justify-center sm:justify-start gap-2 sm:gap-2.5 flex-1 sm:flex-none">
            <button
              type="button"
              onClick={onPrev}
              disabled={!canPrev}
              aria-label="Previous briefing"
              className="w-10 h-10 flex items-center justify-center rounded-full text-[#4D5566] hover:bg-[#EFF1F5] hover:text-[#12151C] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <SkipBack className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onSkipBy(-15)}
              aria-label="Rewind 15 seconds"
              className="h-10 px-2.5 flex items-center gap-1 rounded-full text-xs font-mono tabular-nums text-[#4D5566] hover:bg-[#EFF1F5] hover:text-[#12151C] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>15</span>
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              disabled={item.isGenerating}
              aria-label={
                item.isGenerating
                  ? "Generating audio"
                  : isPlaying
                    ? "Pause briefing"
                    : item.hasAudio
                      ? "Play briefing"
                      : "Generate and play briefing"
              }
              className="w-14 h-14 flex items-center justify-center rounded-full bg-[#1D4ED8] text-white hover:bg-[#1E40AF] active:scale-[0.97] disabled:opacity-70 cursor-pointer transition-all shadow-sm"
            >
              {item.isGenerating ? (
                <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
              ) : isPlaying ? (
                <Pause className="w-6 h-6 fill-current" aria-hidden="true" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-0.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onSkipBy(15)}
              aria-label="Skip forward 15 seconds"
              className="h-10 px-2.5 flex items-center gap-1 rounded-full text-xs font-mono tabular-nums text-[#4D5566] hover:bg-[#EFF1F5] hover:text-[#12151C] cursor-pointer transition-colors"
            >
              <span>15</span>
              <RotateCw className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={!canNext}
              aria-label="Next briefing"
              className="w-10 h-10 flex items-center justify-center rounded-full text-[#4D5566] hover:bg-[#EFF1F5] hover:text-[#12151C] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center justify-center sm:justify-end gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? "Unmute audio" : "Mute audio"}
              className="w-9 h-9 flex items-center justify-center rounded-lg text-[#525A6B] hover:bg-[#EFF1F5] hover:text-[#12151C] cursor-pointer transition-colors"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              aria-label="Volume"
              onChange={(e) => onChangeVolume(Number(e.target.value))}
              className="wayfare-volume-slider w-20 hidden sm:block"
              style={{
                background: `linear-gradient(to right, #4D5566 ${(isMuted ? 0 : volume) * 100}%, #DCE1EB ${(isMuted ? 0 : volume) * 100}%)`,
              }}
            />

            <button
              type="button"
              onClick={onDownloadWav}
              disabled={!item.hasAudio}
              aria-label={`Download audio for ${item.title}`}
              title={item.hasAudio ? "Download WAV audio" : "Generate audio first to download"}
              className="w-9 h-9 flex items-center justify-center rounded-lg text-[#525A6B] hover:bg-[#EFF1F5] hover:text-[#12151C] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Row 2: Dedicated playback speed segmented bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3 w-full sm:w-auto justify-center sm:justify-start">
            <span className="text-xs font-medium text-[#687082] hidden sm:inline">Speed</span>
            <div
              role="group"
              aria-label="Playback speed"
              className="inline-flex items-center p-1 bg-[#EFF1F5] rounded-lg"
            >
              {PLAYBACK_SPEEDS.map((option) => {
                const active = speed === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onChangeSpeed(option)}
                    aria-pressed={active}
                    className={`px-2.5 sm:px-3 py-1.5 text-xs font-mono tabular-nums font-medium rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "bg-white text-[#12151C] shadow-xs"
                        : "text-[#525A6B] hover:text-[#12151C]"
                    }`}
                  >
                    {formatSpeedLabel(option)}
                  </button>
                );
              })}
            </div>
          </div>

          <span className="text-xs text-[#687082] hidden sm:inline font-mono tabular-nums">
            Total {formatCompactDuration(totalAdjusted)} ({formatSpeedLabel(speed)})
          </span>
        </div>
      </div>
    </section>
  );
}
