import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateAdjustedDuration,
  calculateQueueSummary,
  cleanTextForNarration,
  countWords,
  estimateDurationSec,
  extractTitleFromText,
  findActiveChapterIndex,
  formatCompactDuration,
  formatTime,
  generateWaveformBars,
  reorderQueue,
  splitIntoChapters,
  validateComposerInput,
} from "./briefing";

test("countWords and estimateDurationSec calculate spoken runtime accurately", () => {
  assert.equal(countWords(""), 0);
  assert.equal(countWords("   hello   world  "), 2);
  assert.equal(estimateDurationSec(""), 0);
  // 152 words at default 152 wpm -> 60s
  const sample = Array.from({ length: 152 }, (_, i) => `word${i}`).join(" ");
  assert.equal(estimateDurationSec(sample), 60);
});

test("playback speed adjusts remaining duration and formats cleanly", () => {
  assert.equal(calculateAdjustedDuration(180, 1), 180);
  assert.equal(calculateAdjustedDuration(180, 1.5), 120);
  assert.equal(calculateAdjustedDuration(180, 2), 90);
  assert.equal(formatTime(125), "2:05");
  assert.equal(formatTime(3661), "1:01:01");
  assert.equal(formatCompactDuration(45), "45s");
  assert.equal(formatCompactDuration(125), "2m 05s");
  assert.equal(formatCompactDuration(3660), "1h 1m");
});

test("calculateQueueSummary reflects completed items, playback position, and speed", () => {
  const summary = calculateQueueSummary(
    [
      { durationSec: 120, completed: false, playbackPosition: 30 },
      { durationSec: 180, completed: false, playbackPosition: 0 },
      { durationSec: 100, completed: true, playbackPosition: 100 },
    ],
    1.5,
  );
  assert.equal(summary.totalCount, 3);
  assert.equal(summary.unplayedCount, 2);
  assert.equal(summary.totalBaseSec, 400);
  // remaining unplayed base: (120-30) + 180 = 270; at 1.5x -> 180s
  assert.equal(summary.remainingAdjustedSec, 180);
});

test("cleanTextForNarration strips markdown links, urls, headings, and citations", () => {
  const raw = "# City Canopy\n\nRead [the report](https://example.com) for details [12]. See https://foo.bar.\n\n- **Cooler** streets";
  const cleaned = cleanTextForNarration(raw);
  assert.equal(cleaned.includes("https://"), false);
  assert.equal(cleaned.includes("[12]"), false);
  assert.equal(cleaned.includes("# "), false);
  assert.equal(cleaned.includes("the report"), true);
  assert.equal(cleaned.includes("Cooler streets"), true);
});

test("validateComposerInput enforces required text and verbatim limits", () => {
  assert.equal(
    validateComposerInput({ text: "", scriptMode: "brief", format: "single" }).valid,
    false,
  );
  assert.equal(
    validateComposerInput({ text: "too short", scriptMode: "brief", format: "single" }).valid,
    false,
  );
  const longEnough = "This is a realistic research note paragraph with enough detail for a briefing.";
  assert.equal(
    validateComposerInput({ text: longEnough, scriptMode: "brief", format: "single" }).valid,
    true,
  );
  const tooLongVerbatim = "a".repeat(5600);
  assert.equal(
    validateComposerInput({ text: tooLongVerbatim, scriptMode: "verbatim", format: "single" }).valid,
    false,
  );
  assert.equal(
    validateComposerInput({ text: tooLongVerbatim, scriptMode: "brief", format: "single" }).valid,
    true,
  );
});

test("splitIntoChapters and findActiveChapterIndex map timeline proportionally", () => {
  const script = "First short section here.\n\nSecond section has more words for a longer span in the briefing.";
  const chapters = splitIntoChapters(script, "single", 100, undefined, ["Opening", "Deep Context"]);
  assert.equal(chapters.length, 2);
  assert.equal(chapters[0].title, "Opening");
  assert.equal(chapters[1].title, "Deep Context");
  assert.equal(chapters[0].startSec, 0);
  assert.equal(chapters[1].endSec, 100);
  assert.equal(findActiveChapterIndex(chapters, 0, 100), 0);
  assert.equal(findActiveChapterIndex(chapters, 95, 100), 1);
  assert.equal(findActiveChapterIndex(chapters, 100, 100), 1);
});

test("dialogue splitting preserves speakers cleanly", () => {
  const chapters = splitIntoChapters("", "dialogue", 60, [
    { speaker: "Alex", text: "Welcome to the morning briefing." },
    { speaker: "Sam", text: "Glad to be here, let's unpack the transit study." },
  ]);
  assert.equal(chapters.length, 2);
  assert.equal(chapters[0].speaker, "Alex");
  assert.equal(chapters[1].speaker, "Sam");
});

test("reorderQueue moves items immutably and handles invalid indices safely", () => {
  const items = ["a", "b", "c"];
  assert.deepEqual(reorderQueue(items, 2, 0), ["c", "a", "b"]);
  assert.deepEqual(items, ["a", "b", "c"]);
  assert.deepEqual(reorderQueue(items, -1, 1), ["a", "b", "c"]);
  assert.deepEqual(reorderQueue(items, 1, 1), ["a", "b", "c"]);
});

test("extractTitleFromText derives a readable short title", () => {
  assert.equal(
    extractTitleFromText("# Designing Quiet Hours for Deep Research.\nBody text."),
    "Designing Quiet Hours for Deep Research",
  );
});

test("generateWaveformBars is deterministic and bounded", () => {
  const a = generateWaveformBars("briefing-1", 40);
  const b = generateWaveformBars("briefing-1", 40);
  assert.deepEqual(a, b);
  assert.equal(a.length, 40);
  assert.ok(a.every((bar) => bar >= 16 && bar <= 98));
});
