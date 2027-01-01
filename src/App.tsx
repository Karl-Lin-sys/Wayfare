import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_COVER_POOL,
  VOICE_CATALOG,
  type BriefingItem,
  type ComposerValues,
  type NavView,
  type VoiceId,
} from "./types";
import { STARTER_BRIEFINGS } from "./data/seedBriefings";
import {
  deleteAudioBlob,
  loadAudioBlob,
  loadPlayerPrefs,
  loadStoredBriefings,
  saveAudioBlob,
  savePlayerPrefs,
  saveStoredBriefings,
} from "./utils/audioStore";
import {
  cleanTextForNarration,
  countWords,
  estimateDurationSec,
  extractTitleFromText,
  findActiveChapterIndex,
  pickCoverForIndex,
  reorderQueue,
  splitIntoChapters,
} from "./utils/briefing";
import { TopBar } from "./components/TopBar";
import { NowPlayingPanel } from "./components/NowPlayingPanel";
import { TranscriptView } from "./components/TranscriptView";
import { QueuePanel } from "./components/QueuePanel";
import { ComposerView } from "./components/ComposerView";
import { LibraryView } from "./components/LibraryView";
import { VoicesView } from "./components/VoicesView";

function readApiError(response: Response): Promise<string> {
  return response
    .json()
    .then((data) => (typeof data?.error === "string" ? data.error : `Request failed (${response.status}).`))
    .catch(() => `Request failed (${response.status}).`);
}

export default function App() {
  const initialPrefs = useMemo(() => loadPlayerPrefs(), []);

  const [briefings, setBriefings] = useState<BriefingItem[]>(() => {
    const stored = loadStoredBriefings();
    return stored && stored.length > 0 ? stored : STARTER_BRIEFINGS;
  });

  const [activeView, setActiveView] = useState<NavView>("queue");
  const [composerFormat, setComposerFormat] = useState<"single" | "dialogue">("single");
  const [activeId, setActiveId] = useState<string | null>(() => {
    const stored = loadStoredBriefings();
    const list = stored && stored.length > 0 ? stored : STARTER_BRIEFINGS;
    return list[0]?.id ?? null;
  });

  const [speed, setSpeed] = useState<number>(initialPrefs.speed);
  const [volume, setVolume] = useState<number>(initialPrefs.volume);
  const [isMuted, setIsMuted] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState<boolean>(initialPrefs.autoAdvance);
  const [defaultVoice, setDefaultVoice] = useState<VoiceId>(initialPrefs.defaultVoice);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState<number>(() => {
    const stored = loadStoredBriefings();
    const list = stored && stored.length > 0 ? stored : STARTER_BRIEFINGS;
    return list[0]?.playbackPosition ?? 0;
  });

  // Composer state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Voice preview state
  const [previewingVoice, setPreviewingVoice] = useState<VoiceId | null>(null);
  const [previewLoadingVoice, setPreviewLoadingVoice] = useState<VoiceId | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlsRef = useRef<Map<string, string>>(new Map());
  const previewUrlRef = useRef<string | null>(null);

  const activeIndex = useMemo(
    () => briefings.findIndex((item) => item.id === activeId),
    [briefings, activeId],
  );
  const activeItem = activeIndex >= 0 ? briefings[activeIndex] : null;

  const activeChapters = useMemo(() => {
    if (!activeItem) return [];
    return splitIntoChapters(
      activeItem.script,
      activeItem.format,
      activeItem.durationSec,
      activeItem.dialogueLines,
      activeItem.chapterTitles,
    );
  }, [activeItem]);

  const activeChapterIndex = useMemo(
    () =>
      activeItem
        ? findActiveChapterIndex(activeChapters, currentTime, activeItem.durationSec)
        : -1,
    [activeChapters, currentTime, activeItem],
  );

  // Persist playlist metadata
  useEffect(() => {
    saveStoredBriefings(briefings);
  }, [briefings]);

  // Persist player preferences
  useEffect(() => {
    savePlayerPrefs({ speed, volume, autoAdvance, defaultVoice });
  }, [speed, volume, autoAdvance, defaultVoice]);

  // Keep HTMLAudioElement settings synchronized
  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current.clear();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const stopPreview = useCallback(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.src = "";
    }
    setPreviewingVoice(null);
  }, []);

  const resolveAudioUrl = useCallback(async (id: string): Promise<string | null> => {
    const cached = objectUrlsRef.current.get(id);
    if (cached) return cached;
    const blob = await loadAudioBlob(id);
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    objectUrlsRef.current.set(id, url);
    return url;
  }, []);

  const loadItemIntoAudioElement = useCallback(
    async (item: BriefingItem, autoPlay: boolean): Promise<boolean> => {
      const audioEl = audioRef.current;
      if (!audioEl) return false;
      const url = await resolveAudioUrl(item.id);
      if (!url) return false;

      if (audioEl.src !== url) {
        audioEl.src = url;
        audioEl.load();
      }
      audioEl.playbackRate = speed;
      audioEl.volume = isMuted ? 0 : volume;
      audioEl.currentTime = Math.min(item.playbackPosition || 0, Math.max(0, item.durationSec - 0.5));

      if (autoPlay) {
        stopPreview();
        try {
          await audioEl.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      }
      return true;
    },
    [resolveAudioUrl, speed, isMuted, volume, stopPreview],
  );

  // Sync active audio source when switching activeItem
  useEffect(() => {
    let cancelled = false;
    const audioEl = audioRef.current;
    if (!audioEl) return;

    if (!activeItem) {
      audioEl.pause();
      audioEl.src = "";
      setIsPlaying(false);
      setCurrentTime(0);
      return;
    }

    setCurrentTime(activeItem.playbackPosition || 0);
    if (activeItem.hasAudio) {
      void (async () => {
        const url = await resolveAudioUrl(activeItem.id);
        if (cancelled || !audioEl) return;
        if (url && audioEl.src !== url) {
          audioEl.src = url;
          audioEl.load();
          audioEl.playbackRate = speed;
          audioEl.volume = isMuted ? 0 : volume;
          audioEl.currentTime = Math.min(
            activeItem.playbackPosition || 0,
            Math.max(0, activeItem.durationSec - 0.5),
          );
        }
      })();
    } else {
      audioEl.pause();
      audioEl.src = "";
      setIsPlaying(false);
    }

    return () => {
      cancelled = true;
    };
  }, [activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const synthesizeAudioForItem = useCallback(
    async (item: BriefingItem, playWhenReady: boolean): Promise<boolean> => {
      setBriefings((prev) =>
        prev.map((b) =>
          b.id === item.id
            ? { ...b, isGenerating: true, generationStage: "Synthesizing audio…", errorMessage: undefined }
            : b,
        ),
      );

      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: item.script,
            format: item.format,
            voice: item.voice,
            secondaryVoice: item.secondaryVoice,
            style: item.style,
            dialogueLines: item.dialogueLines,
          }),
        });

        if (!res.ok) {
          const message = await readApiError(res);
          throw new Error(message);
        }

        const wavBlob = await res.blob();
        if (wavBlob.size === 0) {
          throw new Error("Received empty audio file from server.");
        }

        const existingUrl = objectUrlsRef.current.get(item.id);
        if (existingUrl) URL.revokeObjectURL(existingUrl);
        const url = URL.createObjectURL(wavBlob);
        objectUrlsRef.current.set(item.id, url);
        await saveAudioBlob(item.id, wavBlob);

        const updated: BriefingItem = {
          ...item,
          hasAudio: true,
          isGenerating: false,
          generationStage: undefined,
          errorMessage: undefined,
        };

        setBriefings((prev) => prev.map((b) => (b.id === item.id ? updated : b)));

        if (playWhenReady) {
          setActiveId(item.id);
          const audioEl = audioRef.current;
          if (audioEl) {
            stopPreview();
            audioEl.src = url;
            audioEl.load();
            audioEl.playbackRate = speed;
            audioEl.volume = isMuted ? 0 : volume;
            audioEl.currentTime = 0;
            try {
              await audioEl.play();
              setIsPlaying(true);
            } catch {
              setIsPlaying(false);
            }
          }
        }
        return true;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to generate audio narration.";
        setBriefings((prev) =>
          prev.map((b) =>
            b.id === item.id
              ? { ...b, isGenerating: false, generationStage: undefined, errorMessage: message }
              : b,
          ),
        );
        return false;
      }
    },
    [speed, isMuted, volume, stopPreview],
  );

  const handleTogglePlay = useCallback(async () => {
    if (!activeItem) return;
    if (activeItem.isGenerating) return;

    if (!activeItem.hasAudio) {
      await synthesizeAudioForItem(activeItem, true);
      return;
    }

    const audioEl = audioRef.current;
    if (!audioEl) return;

    if (isPlaying) {
      audioEl.pause();
      setIsPlaying(false);
    } else {
      stopPreview();
      const loaded = await loadItemIntoAudioElement(activeItem, true);
      if (!loaded) {
        // Blob missing from IndexedDB — re-synthesize transparently
        await synthesizeAudioForItem(activeItem, true);
      }
    }
  }, [activeItem, isPlaying, loadItemIntoAudioElement, synthesizeAudioForItem, stopPreview]);

  const handleSelectItem = useCallback(
    (id: string) => {
      if (id === activeId) return;
      const target = briefings.find((b) => b.id === id);
      if (!target) return;
      setIsPlaying(false);
      setActiveId(id);
      setCurrentTime(target.playbackPosition || 0);
    },
    [activeId, briefings],
  );

  const handleTogglePlayItem = useCallback(
    async (id: string) => {
      if (id === activeId) {
        await handleTogglePlay();
        return;
      }
      const target = briefings.find((b) => b.id === id);
      if (!target) return;
      setActiveId(id);
      setCurrentTime(target.playbackPosition || 0);
      if (target.hasAudio) {
        await loadItemIntoAudioElement(target, true);
      } else {
        await synthesizeAudioForItem(target, true);
      }
    },
    [activeId, briefings, handleTogglePlay, loadItemIntoAudioElement, synthesizeAudioForItem],
  );

  const handleSeek = useCallback(
    (seconds: number) => {
      if (!activeItem) return;
      const clamped = Math.max(0, Math.min(seconds, activeItem.durationSec));
      setCurrentTime(clamped);
      if (audioRef.current && activeItem.hasAudio && audioRef.current.src) {
        audioRef.current.currentTime = clamped;
      }
      setBriefings((prev) =>
        prev.map((b) => (b.id === activeItem.id ? { ...b, playbackPosition: clamped } : b)),
      );
    },
    [activeItem],
  );

  const handleSkipBy = useCallback(
    (delta: number) => {
      if (!activeItem) return;
      handleSeek(currentTime + delta);
    },
    [activeItem, currentTime, handleSeek],
  );

  const handlePrev = useCallback(() => {
    if (activeIndex <= 0) {
      handleSeek(0);
      return;
    }
    const prevItem = briefings[activeIndex - 1];
    if (prevItem) {
      handleSelectItem(prevItem.id);
    }
  }, [activeIndex, briefings, handleSeek, handleSelectItem]);

  const handleNext = useCallback(() => {
    if (activeIndex < 0 || activeIndex >= briefings.length - 1) return;
    const nextItem = briefings[activeIndex + 1];
    if (nextItem) {
      handleSelectItem(nextItem.id);
    }
  }, [activeIndex, briefings, handleSelectItem]);

  const handleMove = useCallback((index: number, direction: -1 | 1) => {
    setBriefings((prev) => reorderQueue(prev, index, index + direction));
  }, []);

  const handleRemove = useCallback(
    (id: string) => {
      const cachedUrl = objectUrlsRef.current.get(id);
      if (cachedUrl) {
        URL.revokeObjectURL(cachedUrl);
        objectUrlsRef.current.delete(id);
      }
      void deleteAudioBlob(id);

      setBriefings((prev) => {
        const next = prev.filter((item) => item.id !== id);
        if (activeId === id) {
          setActiveId(next[0]?.id ?? null);
          setCurrentTime(next[0]?.playbackPosition ?? 0);
          setIsPlaying(false);
        }
        return next;
      });
    },
    [activeId],
  );

  const handleToggleComplete = useCallback((id: string) => {
    setBriefings((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              completed: !item.completed,
              playbackPosition: !item.completed ? item.durationSec : 0,
            }
          : item,
      ),
    );
  }, []);

  const handleDownloadWav = useCallback(async () => {
    if (!activeItem || !activeItem.hasAudio) return;
    const url = await resolveAudioUrl(activeItem.id);
    if (!url) return;
    const safeName = activeItem.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const link = document.createElement("a");
    link.href = url;
    link.download = `${safeName || "wayfare-briefing"}.wav`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }, [activeItem, resolveAudioUrl]);

  const handleRestoreStarters = useCallback(() => {
    setBriefings(STARTER_BRIEFINGS);
    setActiveId(STARTER_BRIEFINGS[0].id);
    setCurrentTime(0);
  }, []);

  const handlePreviewVoice = useCallback(
    async (voice: VoiceId) => {
      setPreviewError(null);
      if (previewingVoice === voice) {
        stopPreview();
        return;
      }

      const option = VOICE_CATALOG.find((v) => v.id === voice);
      if (!option) return;

      stopPreview();
      if (audioRef.current && isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      }

      setPreviewLoadingVoice(voice);
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: option.sampleLine,
            format: "single",
            voice: option.id,
            style: "Warm, natural, articulate morning narrator",
          }),
        });
        if (!res.ok) {
          throw new Error(await readApiError(res));
        }
        const wavBlob = await res.blob();
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        const url = URL.createObjectURL(wavBlob);
        previewUrlRef.current = url;

        const el = previewAudioRef.current;
        if (el) {
          el.src = url;
          el.volume = isMuted ? 0 : volume;
          await el.play();
          setPreviewingVoice(voice);
        }
      } catch (err) {
        setPreviewError(err instanceof Error ? err.message : "Failed to preview voice.");
      } finally {
        setPreviewLoadingVoice(null);
      }
    },
    [previewingVoice, stopPreview, isPlaying, isMuted, volume],
  );

  const handleCreateBriefing = useCallback(
    async (values: ComposerValues) => {
      setIsSubmitting(true);
      setSubmitError(null);

      try {
        let finalTitle = values.title || extractTitleFromText(values.text);
        let summary = values.text.slice(0, 140).trim();
        let script = cleanTextForNarration(values.text);
        let dialogueLines: BriefingItem["dialogueLines"];
        let chapterTitles: string[] | undefined;

        const needsScriptPrep =
          values.scriptMode !== "verbatim" || values.format === "dialogue";

        if (needsScriptPrep) {
          setSubmitStage("Preparing spoken script…");
          const prepRes = await fetch("/api/script/prepare", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: values.text,
              title: values.title,
              category: values.category,
              format: values.format,
              scriptMode: values.scriptMode,
              style: values.style,
            }),
          });
          if (!prepRes.ok) {
            throw new Error(await readApiError(prepRes));
          }
          const prepData = (await prepRes.json()) as {
            title: string;
            summary: string;
            script: string;
            dialogueLines?: Array<{ speaker: string; text: string }>;
            chapterTitles?: string[];
          };
          finalTitle = prepData.title || finalTitle;
          summary = prepData.summary || summary;
          script = prepData.script;
          dialogueLines = prepData.dialogueLines;
          chapterTitles = prepData.chapterTitles;
        }

        const newId = `briefing-${Date.now()}`;
        const coverUrl = pickCoverForIndex(briefings.length + 1, DEFAULT_COVER_POOL);
        const wordCount = countWords(script);
        const estimatedSec = estimateDurationSec(script);

        const newItem: BriefingItem = {
          id: newId,
          title: finalTitle,
          summary,
          category: values.category,
          format: values.format,
          scriptMode: values.scriptMode,
          voice: values.voice,
          secondaryVoice: values.format === "dialogue" ? values.secondaryVoice : undefined,
          style: values.style,
          script,
          dialogueLines,
          chapterTitles,
          coverUrl,
          wordCount,
          durationSec: estimatedSec,
          hasAudio: false,
          isGenerating: true,
          generationStage: "Synthesizing audio…",
          completed: false,
          playbackPosition: 0,
          createdAt: new Date().toISOString(),
        };

        setSubmitStage("Synthesizing audio narration…");
        setBriefings((prev) => [newItem, ...prev]);
        setActiveId(newId);
        setCurrentTime(0);

        const ok = await synthesizeAudioForItem(newItem, true);
        if (ok) {
          setActiveView("queue");
        } else {
          setActiveView("queue");
        }
      } catch (err) {
        setSubmitError(
          err instanceof Error ? err.message : "Could not create audio briefing.",
        );
      } finally {
        setIsSubmitting(false);
        setSubmitStage("");
      }
    },
    [briefings.length, synthesizeAudioForItem],
  );

  // Keyboard shortcuts for commuter playback ergonomics
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }
      if (event.code === "Space" && activeView === "queue" && activeItem) {
        event.preventDefault();
        void handleTogglePlay();
      } else if (event.code === "ArrowRight" && activeView === "queue" && activeItem) {
        event.preventDefault();
        handleSkipBy(15);
      } else if (event.code === "ArrowLeft" && activeView === "queue" && activeItem) {
        event.preventDefault();
        handleSkipBy(-15);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeView, activeItem, handleTogglePlay, handleSkipBy]);

  return (
    <div className="min-h-screen bg-[#F6F7FA] text-[#12151C] flex flex-col">
      {/* Persistent audio elements */}
      <audio
        ref={audioRef}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const duration = e.currentTarget.duration;
          if (Number.isFinite(duration) && duration > 0 && activeId) {
            setBriefings((prev) =>
              prev.map((item) =>
                item.id === activeId ? { ...item, durationSec: Math.round(duration) } : item,
              ),
            );
          }
        }}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime;
          setCurrentTime(t);
        }}
        onEnded={() => {
          setIsPlaying(false);
          if (!activeId) return;
          setBriefings((prev) =>
            prev.map((item) =>
              item.id === activeId
                ? { ...item, completed: true, playbackPosition: item.durationSec }
                : item,
            ),
          );
          if (autoAdvance && activeIndex >= 0 && activeIndex < briefings.length - 1) {
            const nextItem = briefings[activeIndex + 1];
            if (nextItem) {
              setActiveId(nextItem.id);
              setCurrentTime(0);
              if (nextItem.hasAudio) {
                void loadItemIntoAudioElement(nextItem, true);
              } else {
                void synthesizeAudioForItem(nextItem, true);
              }
            }
          }
        }}
      />

      <audio
        ref={previewAudioRef}
        onEnded={() => setPreviewingVoice(null)}
        onError={() => {
          setPreviewingVoice(null);
          setPreviewError("Audio preview failed to play.");
        }}
      />

      <TopBar
        activeView={activeView}
        onNavigate={(view) => {
          setSubmitError(null);
          setPreviewError(null);
          if (view === "compose") {
            setComposerFormat("single");
          }
          setActiveView(view);
        }}
        queueCount={briefings.length}
      />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-6 pt-6 pb-24 md:py-8">
        {activeView === "queue" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-6">
              <NowPlayingPanel
                item={activeItem}
                chapters={activeChapters}
                isPlaying={isPlaying}
                currentTime={currentTime}
                speed={speed}
                volume={volume}
                isMuted={isMuted}
                canPrev={activeIndex > 0}
                canNext={activeIndex >= 0 && activeIndex < briefings.length - 1}
                onTogglePlay={() => void handleTogglePlay()}
                onSeek={handleSeek}
                onSkipBy={handleSkipBy}
                onPrev={handlePrev}
                onNext={handleNext}
                onChangeSpeed={setSpeed}
                onChangeVolume={(v) => {
                  setVolume(v);
                  if (v > 0 && isMuted) setIsMuted(false);
                }}
                onToggleMute={() => setIsMuted((prev) => !prev)}
                onDownloadWav={() => void handleDownloadWav()}
                onRetryGenerate={() => {
                  if (activeItem) void synthesizeAudioForItem(activeItem, true);
                }}
                onToggleComplete={() => {
                  if (activeItem) handleToggleComplete(activeItem.id);
                }}
                onOpenComposer={() => {
                  setComposerFormat("single");
                  setActiveView("compose");
                }}
              />

              {activeItem ? (
                <TranscriptView
                  chapters={activeChapters}
                  activeChapterIndex={activeChapterIndex}
                  hasAudio={activeItem.hasAudio}
                  onJumpToChapter={(sec) => handleSeek(sec)}
                />
              ) : null}
            </div>

            <div className="lg:col-span-5 lg:sticky lg:top-[84px]">
              <QueuePanel
                items={briefings}
                activeId={activeId}
                isPlaying={isPlaying}
                speed={speed}
                autoAdvance={autoAdvance}
                onSelect={handleSelectItem}
                onTogglePlayItem={(id) => void handleTogglePlayItem(id)}
                onMove={handleMove}
                onRemove={handleRemove}
                onToggleAutoAdvance={() => setAutoAdvance((prev) => !prev)}
                onOpenComposer={() => {
                  setComposerFormat("single");
                  setActiveView("compose");
                }}
                onRestoreStarters={handleRestoreStarters}
              />
            </div>
          </div>
        ) : null}

        {activeView === "compose" ? (
          <ComposerView
            key={composerFormat}
            defaultVoice={defaultVoice}
            initialFormat={composerFormat}
            playbackSpeed={speed}
            isSubmitting={isSubmitting}
            submitStage={submitStage}
            submitError={submitError}
            previewingVoice={previewingVoice}
            previewLoadingVoice={previewLoadingVoice}
            previewError={previewError}
            onSubmit={handleCreateBriefing}
            onPreviewVoice={(voice) => void handlePreviewVoice(voice)}
            onCancel={() => setActiveView("queue")}
          />
        ) : null}

        {activeView === "library" ? (
          <LibraryView
            items={briefings}
            activeId={activeId}
            isPlaying={isPlaying}
            speed={speed}
            onPlayItem={(id) => {
              setActiveView("queue");
              void handleTogglePlayItem(id);
            }}
            onToggleComplete={handleToggleComplete}
            onRemove={handleRemove}
            onOpenComposer={() => {
              setComposerFormat("single");
              setActiveView("compose");
            }}
          />
        ) : null}

        {activeView === "voices" ? (
          <VoicesView
            defaultVoice={defaultVoice}
            previewingVoice={previewingVoice}
            previewLoadingVoice={previewLoadingVoice}
            previewError={previewError}
            onSelectDefault={setDefaultVoice}
            onPreviewVoice={(voice) => void handlePreviewVoice(voice)}
            onStartDialogue={() => {
              setComposerFormat("dialogue");
              setActiveView("compose");
            }}
          />
        ) : null}
      </main>
    </div>
  );
}
