import type { BriefingChapter } from "../types";
import { formatTime } from "../utils/briefing";

interface TranscriptViewProps {
  chapters: BriefingChapter[];
  activeChapterIndex: number;
  hasAudio: boolean;
  onJumpToChapter: (startSec: number) => void;
}

export function TranscriptView({
  chapters,
  activeChapterIndex,
  hasAudio,
  onJumpToChapter,
}: TranscriptViewProps) {
  if (chapters.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Briefing transcript"
      className="bg-white border border-[#E2E6EE] rounded-2xl p-5 sm:p-7"
    >
      <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#EFF1F5]">
        <h2 className="font-display text-lg font-medium text-[#12151C] tracking-tight">
          Spoken Script
        </h2>
        <span className="text-xs text-[#687082]">
          {chapters.length} sections · {hasAudio ? "Click any passage to jump" : "Estimated timing"}
        </span>
      </div>

      <div className="mt-4 space-y-2 max-w-[65ch]">
        {chapters.map((chapter, idx) => {
          const isActive = idx === activeChapterIndex;
          return (
            <button
              key={chapter.index}
              type="button"
              onClick={() => onJumpToChapter(chapter.startSec)}
              className={`w-full text-left p-3.5 rounded-xl transition-colors cursor-pointer ${
                isActive ? "bg-[#EEF2FF]" : "hover:bg-[#F6F7FA]"
              }`}
            >
              <div className="flex items-center justify-between gap-3 mb-1.5 text-xs">
                <span
                  className={`font-medium ${
                    isActive ? "text-[#1D4ED8]" : "text-[#4D5566]"
                  }`}
                >
                  {chapter.speaker ? chapter.speaker : `${String(idx + 1).padStart(2, "0")}. ${chapter.title}`}
                </span>
                <span className="font-mono tabular-nums text-[#687082]">
                  {formatTime(chapter.startSec)}
                </span>
              </div>
              <p
                className={`text-[15px] leading-[1.68] ${
                  isActive ? "text-[#12151C]" : "text-[#4D5566]"
                }`}
              >
                {chapter.text}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
