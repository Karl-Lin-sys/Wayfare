import { Headphones, Library, Mic, Plus, ListMusic } from "lucide-react";
import type { NavView } from "../types";

interface TopBarProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
  queueCount: number;
}

const NAV_ITEMS: Array<{ id: NavView; label: string; shortLabel: string }> = [
  { id: "queue", label: "Queue", shortLabel: "Queue" },
  { id: "compose", label: "Add Article", shortLabel: "Add" },
  { id: "library", label: "Library", shortLabel: "Library" },
  { id: "voices", label: "Voices", shortLabel: "Voices" },
];

export function TopBar({ activeView, onNavigate, queueCount }: TopBarProps) {
  return (
    <>
      <header className="sticky top-0 z-30 h-14 md:h-[60px] bg-white/95 backdrop-blur-md border-b border-[#E2E6EE]">
        <div className="max-w-[1280px] h-full mx-auto px-4 md:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onNavigate("queue")}
            className="font-display text-[21px] font-semibold tracking-[-0.02em] text-[#12151C] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#1D4ED8] transition-colors"
          >
            Wayfare
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative py-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isActive
                      ? "text-[#12151C] font-semibold"
                      : "text-[#525A6B] hover:text-[#12151C]"
                  }`}
                >
                  {item.label}
                  {item.id === "queue" && queueCount > 0 ? (
                    <span className="ml-1.5 text-xs font-mono tabular-nums text-[#687082]">
                      {queueCount}
                    </span>
                  ) : null}
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#1D4ED8]"
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("compose")}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs md:text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New Briefing</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar — compact 56px height so header (56px) + nav (56px) = 112px (~13.2% of 844px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/95 backdrop-blur-md border-t border-[#E2E6EE] grid grid-cols-4"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          const Icon =
            item.id === "queue"
              ? ListMusic
              : item.id === "compose"
                ? Plus
                : item.id === "library"
                  ? Library
                  : Mic;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
                isActive ? "text-[#1D4ED8]" : "text-[#525A6B]"
              }`}
            >
              <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
              <span className="whitespace-nowrap">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}

export function BrandEmptyIcon() {
  return <Headphones className="w-6 h-6 text-[#525A6B]" aria-hidden="true" />;
}
