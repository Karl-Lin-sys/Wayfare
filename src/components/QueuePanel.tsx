import { ArrowDown, ArrowUp, Loader2, Pause, Play, Plus, Trash2 } from "lucide-react";
import type { BriefingItem } from "../types";
import {
  calculateAdjustedDuration,
  calculateQueueSummary,
  formatCompactDuration,
  formatSpeedLabel,
} from "../utils/briefing";
import { CoverArt } from "./CoverArt";

interface QueuePanelProps {
  items: BriefingItem[];
  activeId: string | null;
  isPlaying: boolean;
  speed: number;
  autoAdvance: boolean;
  onSelect: (id: string) => void;
  onTogglePlayItem: (id: string) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onRemove: (id: string) => void;
  onToggleAutoAdvance: () => void;
  onOpenComposer: () => void;
  onRestoreStarters: () => void;
}

export function QueuePanel({
  items,
  activeId,
  isPlaying,
  speed,
  autoAdvance,
  onSelect,
  onTogglePlayItem,
  onMove,
  onRemove,
  onToggleAutoAdvance,
  onOpenComposer,
  onRestoreStarters,
}: QueuePanelProps) {
  const summary = calculateQueueSummary(items, speed);

  return (
    <aside
      aria-label="Commute queue"
      className="bg-white border border-[#E2E6EE] rounded-2xl p-5 flex flex-col h-full"
    >
      <div className="pb-4 border-b border-[#EFF1F5]">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-medium text-[#12151C] tracking-tight">
            Commute Queue
          </h2>
          <button
            type="button"
            onClick={onOpenComposer}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add article</span>
          </button>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#687082]">
          <span className="tabular-nums">
            {summary.totalCount} {summary.totalCount === 1 ? "briefing" : "briefings"}
            <span aria-hidden="true" className="mx-1.5">·</span>
            {formatCompactDuration(summary.remainingAdjustedSec)} left at {formatSpeedLabel(speed)}
          </span>
          <button
            type="button"
            onClick={onToggleAutoAdvance}
            aria-pressed={autoAdvance}
            className={`font-medium cursor-pointer transition-colors ${
              autoAdvance ? "text-[#1D4ED8]" : "text-[#687082] hover:text-[#12151C]"
            }`}
          >
            Auto-play: {autoAdvance ? "On" : "Off"}
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-12 px-4 text-center">
          <p className="text-sm font-medium text-[#12151C] mb-1">No briefings queued</p>
          <p className="text-xs text-[#687082] max-w-[240px] mb-5 leading-relaxed">
            Paste an article or research memo to start your morning listening list.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenComposer}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer"
            >
              Paste article
            </button>
            <button
              type="button"
              onClick={onRestoreStarters}
              className="px-3.5 py-2 text-xs font-medium text-[#4D5566] bg-[#EFF1F5] rounded-lg hover:bg-[#E2E6EE] transition-colors cursor-pointer"
            >
              Load samples
            </button>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-[#EFF1F5] mt-1 flex-1" data-testid="queue-list">
          {items.map((item, idx) => {
            const isActive = item.id === activeId;
            const adjusted = calculateAdjustedDuration(item.durationSec, speed);
            const statusText = item.isGenerating
              ? "Generating"
              : item.errorMessage
                ? "Error"
                : item.completed
                  ? "Listened"
                  : item.hasAudio
                    ? "Ready"
                    : "Script ready";

            return (
              <li
                key={item.id}
                data-testid="queue-item"
                className={`py-3.5 px-2 -mx-2 rounded-xl transition-colors ${
                  isActive ? "bg-[#EEF2FF]/70" : "hover:bg-[#F6F7FA]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="relative w-12 h-12 shrink-0 rounded-lg overflow-hidden border border-[#E2E6EE]">
                    <CoverArt
                      src={item.coverUrl}
                      alt={`Artwork for ${item.title}`}
                      className="w-full h-full"
                    />
                    <button
                      type="button"
                      onClick={() => onTogglePlayItem(item.id)}
                      aria-label={
                        isActive && isPlaying
                          ? `Pause '${item.title}'`
                          : `Play '${item.title}'`
                      }
                      className={`absolute inset-0 flex items-center justify-center bg-[#12151C]/45 text-white transition-opacity cursor-pointer ${
                        isActive || item.isGenerating
                          ? "opacity-100"
                          : "opacity-0 hover:opacity-100 focus-visible:opacity-100"
                      }`}
                    >
                      {item.isGenerating ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : isActive && isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onSelect(item.id)}
                      className={`text-left text-sm font-medium leading-snug line-clamp-2 cursor-pointer transition-colors ${
                        isActive
                          ? "text-[#1D4ED8]"
                          : item.completed
                            ? "text-[#687082]"
                            : "text-[#12151C] hover:text-[#1D4ED8]"
                      }`}
                    >
                      {item.title}
                    </button>

                    <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#687082]">
                      <span>{item.format === "dialogue" ? "Two-host" : item.voice}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatCompactDuration(adjusted)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          item.errorMessage
                            ? "text-[#B91C1C] font-medium"
                            : item.hasAudio
                              ? "text-[#1D4ED8]"
                              : ""
                        }
                      >
                        {statusText}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Reorder & Remove row */}
                <div className="mt-1.5 pl-[60px] flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMove(idx, -1)}
                    aria-label={`Move '${item.title}' up`}
                    className="p-1.5 rounded-md text-[#687082] hover:text-[#12151C] hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => onMove(idx, 1)}
                    aria-label={`Move '${item.title}' down`}
                    className="p-1.5 rounded-md text-[#687082] hover:text-[#12151C] hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <span className="flex-1" />
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label={`Remove '${item.title}'`}
                    className="p-1.5 rounded-md text-[#687082] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
