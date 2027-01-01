export type VoiceId = "Kore" | "Puck" | "Charon" | "Fenrir" | "Zephyr";

export type BriefingFormat = "single" | "dialogue";

export type ScriptMode = "brief" | "deep" | "verbatim";

export type SourceCategory = "Article" | "Research Note" | "Essay" | "Memo";

export type NavView = "queue" | "compose" | "library" | "voices";

export interface VoiceOption {
  id: VoiceId;
  name: string;
  register: string;
  description: string;
  bestFor: string;
  sampleLine: string;
  accentSwatch: string;
}

export interface DialogueLine {
  speaker: string;
  text: string;
}

export interface BriefingChapter {
  index: number;
  title: string;
  text: string;
  speaker?: string;
  startSec: number;
  endSec: number;
}

export interface BriefingItem {
  id: string;
  title: string;
  summary: string;
  category: SourceCategory;
  format: BriefingFormat;
  scriptMode: ScriptMode;
  voice: VoiceId;
  secondaryVoice?: VoiceId;
  style: string;
  script: string;
  dialogueLines?: DialogueLine[];
  chapterTitles?: string[];
  coverUrl: string;
  wordCount: number;
  durationSec: number;
  hasAudio: boolean;
  isGenerating?: boolean;
  generationStage?: string;
  errorMessage?: string;
  completed: boolean;
  playbackPosition: number;
  createdAt: string;
  isStarter?: boolean;
}

export interface ComposerValues {
  title: string;
  category: SourceCategory;
  text: string;
  format: BriefingFormat;
  scriptMode: ScriptMode;
  voice: VoiceId;
  secondaryVoice: VoiceId;
  style: string;
}

export const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;

export const NARRATION_STYLES = [
  {
    label: "Calm editorial",
    direction: "Calm, measured, clear morning radio narrator with warm natural phrasing",
  },
  {
    label: "Crisp briefing",
    direction: "Focused, articulate news briefing host with brisk confident pacing",
  },
  {
    label: "Warm storyteller",
    direction: "Relaxed, engaging long-form essay narrator with gentle cadence",
  },
  {
    label: "Analytical",
    direction: "Clear, precise research narrator emphasizing structure and key distinctions",
  },
] as const;

export const VOICE_CATALOG: VoiceOption[] = [
  {
    id: "Kore",
    name: "Kore",
    register: "Warm alto",
    description: "Balanced and composed, designed for clear morning reading and thoughtful essays.",
    bestFor: "Daily briefings, essays, policy notes",
    sampleLine:
      "Good morning. Here is your three-minute briefing on how shaded city corridors are reshaping summer transit.",
    accentSwatch: "#1E3A8A",
  },
  {
    id: "Puck",
    name: "Puck",
    register: "Bright tenor",
    description: "Upbeat and conversational, keeping dense technical notes brisk without feeling rushed.",
    bestFor: "Two-host dialogue, product memos, science digests",
    sampleLine:
      "Wait until you hear the third finding in this battery report. Cold-weather range actually improved faster than expected.",
    accentSwatch: "#0F766E",
  },
  {
    id: "Charon",
    name: "Charon",
    register: "Deep baritone",
    description: "Unrushed, resonant delivery suited for long-form reporting and evening commutes.",
    bestFor: "Deep dives, research papers, historical essays",
    sampleLine:
      "Across four decades of urban transit planning, the quietest stations consistently saw the highest weekday ridership.",
    accentSwatch: "#334155",
  },
  {
    id: "Fenrir",
    name: "Fenrir",
    register: "Crisp mid-low",
    description: "Direct and articulate with sharp diction for technical summaries and executive notes.",
    bestFor: "Engineering docs, earnings memos, briefings",
    sampleLine:
      "Three constraints explain why the first rollout stalled, and each one maps cleanly to grid storage timing.",
    accentSwatch: "#3730A3",
  },
  {
    id: "Zephyr",
    name: "Zephyr",
    register: "Light soprano",
    description: "Airy, lucid pacing that keeps multi-paragraph articles effortless to follow on headphones.",
    bestFor: "Design essays, morning summaries, interviews",
    sampleLine:
      "Designing a quiet hour before noon often begins by deciding which meetings never needed a calendar slot.",
    accentSwatch: "#475569",
  },
];

export const DEFAULT_COVER_POOL = [
  "/src/assets/images/cover_morning_commute_1798804393097.jpg",
  "/src/assets/images/cover_urban_canopy_1798804392737.jpg",
  "/src/assets/images/cover_solid_state_1798804392216.jpg",
  "/src/assets/images/cover_quiet_hours_1798804392598.jpg",
] as const;
