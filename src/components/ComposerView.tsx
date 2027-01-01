import { useState } from "react";
import { AlertCircle, Loader2, Play, Square, Volume2 } from "lucide-react";
import {
  NARRATION_STYLES,
  VOICE_CATALOG,
  type BriefingFormat,
  type ComposerValues,
  type ScriptMode,
  type SourceCategory,
  type VoiceId,
} from "../types";
import { COMPOSER_SAMPLES } from "../data/seedBriefings";
import {
  calculateAdjustedDuration,
  countWords,
  estimateScriptDurationForMode,
  formatCompactDuration,
  formatSpeedLabel,
  validateComposerInput,
} from "../utils/briefing";

interface ComposerViewProps {
  defaultVoice: VoiceId;
  initialFormat?: BriefingFormat;
  playbackSpeed: number;
  isSubmitting: boolean;
  submitStage: string;
  submitError: string | null;
  previewingVoice: VoiceId | null;
  previewLoadingVoice: VoiceId | null;
  previewError: string | null;
  onSubmit: (values: ComposerValues) => Promise<void>;
  onPreviewVoice: (voice: VoiceId) => void;
  onCancel: () => void;
}

const CATEGORIES: SourceCategory[] = ["Article", "Research Note", "Essay", "Memo"];

export function ComposerView({
  defaultVoice,
  initialFormat = "single",
  playbackSpeed,
  isSubmitting,
  submitStage,
  submitError,
  previewingVoice,
  previewLoadingVoice,
  previewError,
  onSubmit,
  onPreviewVoice,
  onCancel,
}: ComposerViewProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<SourceCategory>("Article");
  const [text, setText] = useState("");
  const [format, setFormat] = useState<BriefingFormat>(initialFormat);
  const [scriptMode, setScriptMode] = useState<ScriptMode>("brief");
  const [voice, setVoice] = useState<VoiceId>(defaultVoice);
  const [secondaryVoice, setSecondaryVoice] = useState<VoiceId>(
    defaultVoice === "Puck" ? "Kore" : "Puck",
  );
  const [style, setStyle] = useState<string>(NARRATION_STYLES[0].direction);
  const [validationError, setValidationError] = useState<string | null>(null);

  const words = countWords(text);
  const baseEstSec = estimateScriptDurationForMode(text, scriptMode);
  const adjustedEstSec = calculateAdjustedDuration(baseEstSec, playbackSpeed);

  const handleLoadSample = (sampleIndex: number) => {
    const sample = COMPOSER_SAMPLES[sampleIndex];
    if (!sample) return;
    setTitle(sample.title);
    setCategory(sample.category);
    setText(sample.text);
    setValidationError(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateComposerInput({ text, scriptMode, format });
    if (!check.valid) {
      setValidationError(check.error || "Please check your article text.");
      return;
    }
    setValidationError(null);
    await onSubmit({
      title: title.trim(),
      category,
      text: text.trim(),
      format,
      scriptMode,
      voice,
      secondaryVoice,
      style,
    });
  };

  const displayError = validationError || submitError;
  const isVoiceLoading = previewLoadingVoice === voice;
  const isVoicePlaying = previewingVoice === voice;

  return (
    <div className="max-w-[1160px] mx-auto">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium text-[#12151C] tracking-[-0.02em]">
            New Audio Briefing
          </h1>
          <p className="mt-1.5 text-sm text-[#525A6B] max-w-[60ch]">
            Paste a long-form article, essay, or rough research notes. Wayfare prepares a clean spoken script and synthesizes natural audio for your commute queue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#687082]">Try sample:</span>
          {COMPOSER_SAMPLES.map((sample, idx) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => handleLoadSample(idx)}
              disabled={isSubmitting}
              className="px-3 py-1.5 font-medium text-[#4D5566] bg-white border border-[#E2E6EE] rounded-lg hover:border-[#1D4ED8]/40 hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleFormSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Source article input */}
        <section className="lg:col-span-7 bg-white border border-[#E2E6EE] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="briefing-title"
                className="block text-xs font-medium text-[#4D5566] mb-1.5"
              >
                Title (optional)
              </label>
              <input
                id="briefing-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isSubmitting}
                placeholder="Auto-detected from your article if blank"
                className="w-full px-3.5 py-2.5 text-sm text-[#12151C] placeholder:text-[#8891A3] bg-[#F6F7FA] border border-[#E2E6EE] rounded-lg focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="briefing-category"
                className="block text-xs font-medium text-[#4D5566] mb-1.5"
              >
                Source type
              </label>
              <select
                id="briefing-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SourceCategory)}
                disabled={isSubmitting}
                className="w-full px-3 py-2.5 text-sm text-[#12151C] bg-[#F6F7FA] border border-[#E2E6EE] rounded-lg focus:bg-white transition-colors"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-3 mb-1.5">
              <label
                htmlFor="briefing-text"
                className="text-xs font-medium text-[#4D5566]"
              >
                Article or research notes
              </label>
              <span className="text-xs font-mono tabular-nums text-[#687082]">
                {words.toLocaleString()} {words === 1 ? "word" : "words"}
                {words > 0
                  ? ` · ~${formatCompactDuration(adjustedEstSec)} at ${formatSpeedLabel(playbackSpeed)}`
                  : ""}
              </span>
            </div>

            <textarea
              id="briefing-text"
              rows={14}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (validationError) setValidationError(null);
              }}
              disabled={isSubmitting}
              placeholder="Paste full article prose, meeting highlights, paper abstracts, or markdown notes here..."
              className="w-full px-4 py-3.5 text-[15px] leading-relaxed text-[#12151C] placeholder:text-[#8891A3] bg-[#F6F7FA] border border-[#E2E6EE] rounded-xl focus:bg-white transition-colors resize-y"
            />
          </div>

          {displayError ? (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-2.5 text-sm text-[#991B1B]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{displayError}</span>
            </div>
          ) : null}
        </section>

        {/* Right: Audio settings & generate CTA */}
        <section className="lg:col-span-5 bg-white border border-[#E2E6EE] rounded-2xl p-5 sm:p-6 space-y-5">
          <div>
            <span className="block text-xs font-medium text-[#4D5566] mb-2">
              Listening format
            </span>
            <div className="grid grid-cols-2 p-1 bg-[#EFF1F5] rounded-lg gap-1">
              <button
                type="button"
                onClick={() => setFormat("single")}
                aria-pressed={format === "single"}
                disabled={isSubmitting}
                className={`py-2 px-3 text-xs font-medium rounded-md transition-all cursor-pointer ${
                  format === "single"
                    ? "bg-white text-[#12151C] shadow-xs"
                    : "text-[#525A6B] hover:text-[#12151C]"
                }`}
              >
                Single narrator
              </button>
              <button
                type="button"
                onClick={() => setFormat("dialogue")}
                aria-pressed={format === "dialogue"}
                disabled={isSubmitting}
                className={`py-2 px-3 text-xs font-medium rounded-md transition-all cursor-pointer ${
                  format === "dialogue"
                    ? "bg-white text-[#12151C] shadow-xs"
                    : "text-[#525A6B] hover:text-[#12151C]"
                }`}
              >
                Two-host dialogue
              </button>
            </div>
            <p className="mt-1.5 text-xs text-[#687082]">
              {format === "single"
                ? "Fast, crisp narration suited for solo listening."
                : "Conversational back-and-forth briefing between two hosts."}
            </p>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#4D5566] mb-2">
              Script length
            </span>
            <div className="grid grid-cols-3 p-1 bg-[#EFF1F5] rounded-lg gap-1">
              {(
                [
                  { id: "brief", label: "Brief ~2m" },
                  { id: "deep", label: "Deep ~5m" },
                  { id: "verbatim", label: "Verbatim" },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setScriptMode(option.id);
                    if (validationError) setValidationError(null);
                  }}
                  aria-pressed={scriptMode === option.id}
                  disabled={isSubmitting}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-all whitespace-nowrap cursor-pointer ${
                    scriptMode === option.id
                      ? "bg-white text-[#12151C] shadow-xs"
                      : "text-[#525A6B] hover:text-[#12151C]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-[#687082]">
              {scriptMode === "verbatim"
                ? "Reads cleaned source prose directly without summarizing."
                : scriptMode === "brief"
                  ? "Distills key arguments into a focused two-minute commute script."
                  : "Expands nuances and takeaways into a fuller five-minute briefing."}
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="primary-voice"
                  className="text-xs font-medium text-[#4D5566]"
                >
                  {format === "dialogue" ? "Host A voice (Alex)" : "Narrator voice"}
                </label>
                <button
                  type="button"
                  onClick={() => onPreviewVoice(voice)}
                  disabled={isVoiceLoading || isSubmitting}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer disabled:opacity-50"
                >
                  {isVoiceLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                  ) : isVoicePlaying ? (
                    <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                  ) : (
                    <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                  )}
                  <span>{isVoicePlaying ? "Stop" : "Preview"}</span>
                </button>
              </div>
              <select
                id="primary-voice"
                value={voice}
                onChange={(e) => setVoice(e.target.value as VoiceId)}
                disabled={isSubmitting}
                className="w-full px-3 py-2.5 text-sm text-[#12151C] bg-[#F6F7FA] border border-[#E2E6EE] rounded-lg focus:bg-white transition-colors"
              >
                {VOICE_CATALOG.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} — {v.register}
                  </option>
                ))}
              </select>
            </div>

            {format === "dialogue" ? (
              <div>
                <label
                  htmlFor="secondary-voice"
                  className="block text-xs font-medium text-[#4D5566] mb-1.5"
                >
                  Host B voice (Sam)
                </label>
                <select
                  id="secondary-voice"
                  value={secondaryVoice}
                  onChange={(e) => setSecondaryVoice(e.target.value as VoiceId)}
                  disabled={isSubmitting}
                  className="w-full px-3 py-2.5 text-sm text-[#12151C] bg-[#F6F7FA] border border-[#E2E6EE] rounded-lg focus:bg-white transition-colors"
                >
                  {VOICE_CATALOG.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} — {v.register}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {previewError ? (
              <p className="text-xs text-[#991B1B]" role="alert">
                {previewError}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="narration-style"
              className="block text-xs font-medium text-[#4D5566] mb-1.5"
            >
              Delivery tone
            </label>
            <select
              id="narration-style"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              disabled={isSubmitting}
              className="w-full px-3 py-2.5 text-sm text-[#12151C] bg-[#F6F7FA] border border-[#E2E6EE] rounded-lg focus:bg-white transition-colors"
            >
              {NARRATION_STYLES.map((item) => (
                <option key={item.label} value={item.direction}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2 border-t border-[#EFF1F5] flex flex-col gap-2.5">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] active:scale-[0.99] disabled:opacity-70 transition-all cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>{submitStage || "Creating audio briefing…"}</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                  <span>Generate Audio Briefing</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="w-full py-2 px-4 text-xs font-medium text-[#525A6B] hover:text-[#12151C] transition-colors cursor-pointer"
            >
              Back to queue
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
