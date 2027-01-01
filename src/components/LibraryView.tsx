import { useMemo, useState } from "react";
import { Check, Pause, Play, Search, Trash2 } from "lucide-react";
import type { BriefingItem } from "../types";
import { calculateAdjustedDuration, formatCompactDuration } from "../utils/briefing";
import { CoverArt } from "./CoverArt";

type LibraryFilter = "all" | "single" | "dialogue" | "audio" | "completed";

interface LibraryViewProps {
  items: BriefingItem[];
  activeId: string | null;
  isPlaying: boolean;
  speed: number;
  onPlayItem: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onRemove: (id: string) => void;
  onOpenComposer: () => void;
}

const FILTERS: Array<{ id: LibraryFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "single", label: "Single Narrator" },
  { id: "dialogue", label: "Two-Host" },
  { id: "audio", label: "Audio Ready" },
  { id: "completed", label: "Listened" },
];

export function LibraryView({
  items,
  activeId,
  isPlaying,
  speed,
  onPlayItem,
  onToggleComplete,
  onRemove,
  onOpenComposer,
}: LibraryViewProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<LibraryFilter>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === "single" && item.format !== "single") return false;
      if (filter === "dialogue" && item.format !== "dialogue") return false;
      if (filter === "audio" && !item.hasAudio) return false;
      if (filter === "completed" && !item.completed) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.voice.toLowerCase().includes(q)
      );
    });
  }, [items, query, filter]);

  return (
    <div className="max-w-[1160px] mx-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium text-[#12151C] tracking-[-0.02em]">
            Library
          </h1>
          <p className="mt-1 text-sm text-[#525A6B]">
            <span className="tabular-nums">{filtered.length}</span> of{" "}
            <span className="tabular-nums">{items.length}</span> briefings shown
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-[#687082] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search briefings"
            placeholder="Search titles or topics..."
            className="w-full pl-9 pr-3 py-2 text-sm text-[#12151C] placeholder:text-[#8891A3] bg-white border border-[#E2E6EE] rounded-lg"
          />
        </div>
      </div>

      <div
        role="group"
        aria-label="Filter library"
        className="mb-5 flex flex-wrap items-center gap-1 p-1 bg-[#EFF1F5] rounded-lg w-fit"
      >
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              aria-pressed={active}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap cursor-pointer ${
                active
                  ? "bg-white text-[#12151C] shadow-xs"
                  : "text-[#525A6B] hover:text-[#12151C]"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E6EE] rounded-2xl p-10 text-center">
          <p className="text-sm font-medium text-[#12151C] mb-1">
            {items.length === 0 ? "Your library is empty" : "No briefings match that filter"}
          </p>
          <p className="text-xs text-[#687082] mb-5">
            {items.length === 0
              ? "Add your first article to start building your commute collection."
              : "Try clearing the search query or selecting All."}
          </p>
          {items.length === 0 ? (
            <button
              type="button"
              onClick={onOpenComposer}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] cursor-pointer"
            >
              Add article
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
              className="px-4 py-2 text-xs font-medium text-[#4D5566] bg-[#EFF1F5] rounded-lg hover:bg-[#E2E6EE] cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <ul className="bg-white border border-[#E2E6EE] rounded-2xl divide-y divide-[#EFF1F5]">
          {filtered.map((item) => {
            const isActive = item.id === activeId;
            const adjusted = calculateAdjustedDuration(item.durationSec, speed);

            return (
              <li
                key={item.id}
                data-testid="library-item"
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-[#F9FAFC] transition-colors"
              >
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <div className="w-14 h-14 shrink-0 rounded-xl overflow-hidden border border-[#E2E6EE]">
                    <CoverArt
                      src={item.coverUrl}
                      alt={`Artwork for ${item.title}`}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-lg font-medium text-[#12151C] leading-snug">
                      {item.title}
                    </h2>
                    <p className="text-xs text-[#525A6B] mt-0.5 line-clamp-1">{item.summary}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#687082]">
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.format === "dialogue" ? "Two-host" : "Single narrator"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.voice}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatCompactDuration(adjusted)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {item.completed
                          ? "Listened"
                          : item.hasAudio
                            ? "Audio ready"
                            : "Script ready"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:shrink-0 pl-[72px] sm:pl-0">
                  <button
                    type="button"
                    onClick={() => onPlayItem(item.id)}
                    aria-label={
                      isActive && isPlaying ? `Pause '${item.title}'` : `Open '${item.title}'`
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {isActive && isPlaying ? (
                      <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    )}
                    <span>{isActive && isPlaying ? "Pause" : "Listen"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleComplete(item.id)}
                    aria-label={
                      item.completed
                        ? `Mark '${item.title}' unplayed`
                        : `Mark '${item.title}' listened`
                    }
                    className="p-2 rounded-lg text-[#525A6B] hover:bg-[#EFF1F5] hover:text-[#12151C] transition-colors cursor-pointer"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label={`Delete '${item.title}'`}
                    className="p-2 rounded-lg text-[#525A6B] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
