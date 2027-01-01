import { AlertCircle, Check, Loader2, Play, Square } from "lucide-react";
import { VOICE_CATALOG, type VoiceId } from "../types";

interface VoicesViewProps {
  defaultVoice: VoiceId;
  previewingVoice: VoiceId | null;
  previewLoadingVoice: VoiceId | null;
  previewError: string | null;
  onSelectDefault: (voice: VoiceId) => void;
  onPreviewVoice: (voice: VoiceId) => void;
  onStartDialogue: () => void;
}

export function VoicesView({
  defaultVoice,
  previewingVoice,
  previewLoadingVoice,
  previewError,
  onSelectDefault,
  onPreviewVoice,
  onStartDialogue,
}: VoicesViewProps) {
  return (
    <div className="max-w-[1160px] mx-auto">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-medium text-[#12151C] tracking-[-0.02em]">
          Narrator Voices
        </h1>
        <p className="mt-1.5 text-sm text-[#525A6B] max-w-[60ch]">
          Audition voices for your commute playlist and pick a default narrator for new briefings.
        </p>
      </div>

      {previewError ? (
        <div
          role="alert"
          className="mb-5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-2.5 text-sm text-[#991B1B]"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{previewError}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {VOICE_CATALOG.map((voice) => {
          const isDefault = defaultVoice === voice.id;
          const isLoading = previewLoadingVoice === voice.id;
          const isPlaying = previewingVoice === voice.id;

          return (
            <article
              key={voice.id}
              className={`bg-white rounded-2xl p-6 flex flex-col justify-between border transition-colors ${
                isDefault ? "border-[#1D4ED8]/50" : "border-[#E2E6EE]"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div
                    aria-hidden="true"
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-display text-lg font-medium shrink-0"
                    style={{ backgroundColor: voice.accentSwatch }}
                  >
                    {voice.name.slice(0, 1)}
                  </div>
                  <span className="text-xs text-[#687082]">{voice.register}</span>
                </div>

                <h2 className="font-display text-xl font-medium text-[#12151C] mb-1.5">
                  {voice.name}
                </h2>
                <p className="text-sm text-[#525A6B] leading-relaxed mb-3">
                  {voice.description}
                </p>
                <p className="text-xs text-[#687082]">
                  Best for: {voice.bestFor}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#EFF1F5] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onPreviewVoice(voice.id)}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#12151C] bg-[#EFF1F5] rounded-lg hover:bg-[#E2E6EE] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : isPlaying ? (
                    <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  )}
                  <span>{isLoading ? "Loading…" : isPlaying ? "Stop sample" : "Preview voice"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectDefault(voice.id)}
                  aria-pressed={isDefault}
                  className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                    isDefault
                      ? "text-[#1D4ED8]"
                      : "text-[#525A6B] hover:text-[#12151C]"
                  }`}
                >
                  {isDefault ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Default</span>
                    </>
                  ) : (
                    <span>Set default</span>
                  )}
                </button>
              </div>
            </article>
          );
        })}

        <article className="bg-[#EEF2FF]/60 rounded-2xl p-6 flex flex-col justify-between border border-[#D8E1FB]">
          <div>
            <p className="text-xs font-medium text-[#1D4ED8] mb-3">Paired Format</p>
            <h2 className="font-display text-xl font-medium text-[#12151C] mb-2">
              Two-Host Briefing
            </h2>
            <p className="text-sm text-[#4D5566] leading-relaxed">
              Pair any two voices to turn dense research memos into a lively back-and-forth conversation suited for longer rides.
            </p>
          </div>
          <div className="mt-6 pt-4 border-t border-[#D8E1FB]">
            <button
              type="button"
              onClick={onStartDialogue}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap"
            >
              Create dialogue briefing
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
