import type {
  BriefingChapter,
  BriefingFormat,
  BriefingItem,
  DialogueLine,
  ScriptMode,
} from "../types";

export const DEFAULT_SPEECH_WPM = 152;
export const MAX_VERBATIM_CHARS = 5500;
export const MAX_PASTE_CHARS = 45000;
export const MIN_PASTE_CHARS = 40;

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export function estimateDurationSec(text: string, wpm: number = DEFAULT_SPEECH_WPM): number {
  const words = countWords(text);
  if (words === 0 || wpm <= 0) return 0;
  return Math.max(8, Math.round((words / wpm) * 60));
}

export function estimateScriptDurationForMode(rawText: string, mode: ScriptMode): number {
  const words = countWords(rawText);
  if (words === 0) return 0;
  if (mode === "brief") {
    return Math.min(estimateDurationSec(rawText), 135);
  }
  if (mode === "deep") {
    return Math.min(Math.max(estimateDurationSec(rawText), 120), 310);
  }
  return estimateDurationSec(rawText);
}

export function calculateAdjustedDuration(durationSec: number, speed: number): number {
  if (!Number.isFinite(durationSec) || durationSec <= 0) return 0;
  const safeSpeed = Number.isFinite(speed) && speed > 0 ? speed : 1;
  return Math.round(durationSec / safeSpeed);
}

export function formatTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hours = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const paddedSecs = String(secs).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, "0")}:${paddedSecs}`;
  }
  return `${mins}:${paddedSecs}`;
}

export function formatCompactDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  if (clamped < 60) {
    return `${clamped}s`;
  }
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  if (mins >= 60) {
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    return remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
  }
  return secs > 0 ? `${mins}m ${String(secs).padStart(2, "0")}s` : `${mins}m`;
}

export function formatSpeedLabel(speed: number): string {
  if (speed === 1) return "1×";
  if (speed === 2) return "2×";
  return `${speed}×`;
}

export function calculateQueueSummary(
  items: Pick<BriefingItem, "durationSec" | "completed" | "playbackPosition">[],
  speed: number,
): {
  totalCount: number;
  unplayedCount: number;
  totalBaseSec: number;
  remainingAdjustedSec: number;
} {
  const unplayed = items.filter((item) => !item.completed);
  const totalBaseSec = items.reduce((sum, item) => sum + Math.max(0, item.durationSec), 0);
  const remainingBaseSec = unplayed.reduce(
    (sum, item) => sum + Math.max(0, item.durationSec - Math.min(item.playbackPosition, item.durationSec)),
    0,
  );

  return {
    totalCount: items.length,
    unplayedCount: unplayed.length,
    totalBaseSec,
    remainingAdjustedSec: calculateAdjustedDuration(remainingBaseSec, speed),
  };
}

export function cleanTextForNarration(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/\[\d+\]/g, "")
    .replace(/\*{1,3}([^*]+)\*{1,3}/g, "$1")
    .replace(/_{1,2}([^_]+)_{1,2}/g, "$1")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function extractTitleFromText(rawText: string): string {
  const firstLine = rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/^#{1,6}\s*/, "").trim())
    .find((line) => line.length >= 4);

  if (!firstLine) return "Untitled Briefing";
  const words = firstLine.replace(/[.?!:;]+$/, "").split(/\s+/).slice(0, 9);
  const joined = words.join(" ");
  return joined.length > 68 ? `${joined.slice(0, 65).trimEnd()}…` : joined;
}

export function validateComposerInput(input: {
  text: string;
  scriptMode: ScriptMode;
  format: BriefingFormat;
}): { valid: boolean; error?: string } {
  const trimmed = input.text.trim();
  if (!trimmed) {
    return { valid: false, error: "Paste an article, essay, or research notes to create a briefing." };
  }
  if (trimmed.length < MIN_PASTE_CHARS) {
    return {
      valid: false,
      error: `Please paste at least ${MIN_PASTE_CHARS} characters so there is enough context to narrate.`,
    };
  }
  if (trimmed.length > MAX_PASTE_CHARS) {
    return {
      valid: false,
      error: `Input is too long (${trimmed.length.toLocaleString()} characters). Trim it below ${MAX_PASTE_CHARS.toLocaleString()} characters.`,
    };
  }
  if (input.scriptMode === "verbatim" && input.format === "single" && trimmed.length > MAX_VERBATIM_CHARS) {
    return {
      valid: false,
      error: `Clean verbatim audio supports up to ${MAX_VERBATIM_CHARS.toLocaleString()} characters per track. Switch to Commute Summary or Deep Dive to condense it.`,
    };
  }
  return { valid: true };
}

export function splitIntoChapters(
  script: string,
  format: BriefingFormat,
  durationSec: number,
  dialogueLines?: DialogueLine[],
  chapterTitles?: string[],
): BriefingChapter[] {
  const safeDuration = Math.max(1, durationSec);

  if (format === "dialogue" && dialogueLines && dialogueLines.length > 0) {
    const weights = dialogueLines.map((line) => Math.max(1, countWords(line.text)));
    const totalWeight = weights.reduce((acc, w) => acc + w, 0);
    let cursor = 0;
    return dialogueLines.map((line, idx) => {
      const span = (weights[idx] / totalWeight) * safeDuration;
      const startSec = cursor;
      cursor = idx === dialogueLines.length - 1 ? safeDuration : cursor + span;
      return {
        index: idx,
        title: chapterTitles?.[idx] || line.speaker,
        speaker: line.speaker,
        text: line.text,
        startSec,
        endSec: cursor,
      };
    });
  }

  const rawParagraphs = script
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (rawParagraphs.length === 0) {
    return [];
  }

  const weights = rawParagraphs.map((p) => Math.max(1, countWords(p)));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  let cursor = 0;

  return rawParagraphs.map((paragraph, idx) => {
    const speakerMatch = format === "dialogue" ? paragraph.match(/^([A-Za-z]{2,20}):\s*([\s\S]+)$/) : null;
    const speaker = speakerMatch ? speakerMatch[1].trim() : undefined;
    const body = speakerMatch ? speakerMatch[2].trim() : paragraph;
    const span = (weights[idx] / totalWeight) * safeDuration;
    const startSec = cursor;
    cursor = idx === rawParagraphs.length - 1 ? safeDuration : cursor + span;
    const fallbackTitle = speaker || `Section ${idx + 1}`;
    return {
      index: idx,
      title: chapterTitles?.[idx] || fallbackTitle,
      speaker,
      text: body,
      startSec,
      endSec: cursor,
    };
  });
}

export function findActiveChapterIndex(
  chapters: BriefingChapter[],
  currentTime: number,
  durationSec: number,
): number {
  if (chapters.length === 0) return -1;
  if (currentTime <= 0) return 0;
  if (durationSec > 0 && currentTime >= durationSec) return chapters.length - 1;

  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    if (currentTime >= ch.startSec && currentTime < ch.endSec) {
      return i;
    }
  }
  return chapters.length - 1;
}

export function reorderQueue<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items.slice();
  }
  const next = items.slice();
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function generateWaveformBars(seedString: string, count = 64): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedString.length; i++) {
    hash ^= seedString.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < count; i++) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const normalized = (Math.abs(hash) % 1000) / 1000;
    const phraseEnvelope = 0.45 + 0.55 * Math.abs(Math.sin((i / count) * Math.PI * 5.2));
    const height = Math.round((0.2 + normalized * 0.8 * phraseEnvelope) * 100);
    bars.push(Math.max(16, Math.min(98, height)));
  }
  return bars;
}

export function pickCoverForIndex(index: number, pool: readonly string[]): string {
  if (pool.length === 0) return "";
  return pool[Math.abs(index) % pool.length];
}
