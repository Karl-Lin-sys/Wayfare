import type { BriefingItem, VoiceId } from "../types";

const DB_NAME = "wayfare_audio_db";
const DB_VERSION = 1;
const STORE_NAME = "wav_blobs";

const ITEMS_KEY = "wayfare.briefings.v1";
const PREFS_KEY = "wayfare.prefs.v1";

export interface PlayerPrefs {
  speed: number;
  volume: number;
  autoAdvance: boolean;
  defaultVoice: VoiceId;
}

const DEFAULT_PREFS: PlayerPrefs = {
  speed: 1,
  volume: 0.9,
  autoAdvance: true,
  defaultVoice: "Kore",
};

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"));
  });
}

export async function saveAudioBlob(id: string, blob: Blob): Promise<void> {
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to store audio"));
    });
    db.close();
  } catch {
    // Storage quota or private browsing fallback — keep playing from memory URL.
  }
}

export async function loadAudioBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openAudioDb();
    const result = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null);
      req.onerror = () => reject(req.error ?? new Error("Failed to read audio"));
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function deleteAudioBlob(id: string): Promise<void> {
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to delete audio"));
    });
    db.close();
  } catch {
    // Ignore storage cleanup errors
  }
}

export function loadStoredBriefings(): BriefingItem[] | null {
  try {
    const raw = localStorage.getItem(ITEMS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.map((item) => ({
      ...item,
      isGenerating: false,
      generationStage: undefined,
      errorMessage: undefined,
    }));
  } catch {
    return null;
  }
}

export function saveStoredBriefings(items: BriefingItem[]): void {
  try {
    const serializable = items.map(
      ({ isGenerating: _g, generationStage: _s, errorMessage: _e, ...rest }) => rest,
    );
    localStorage.setItem(ITEMS_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore quota errors
  }
}

export function loadPlayerPrefs(): PlayerPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<PlayerPrefs>;
    return {
      speed: typeof parsed.speed === "number" && parsed.speed > 0 ? parsed.speed : 1,
      volume:
        typeof parsed.volume === "number" && parsed.volume >= 0 && parsed.volume <= 1
          ? parsed.volume
          : 0.9,
      autoAdvance: typeof parsed.autoAdvance === "boolean" ? parsed.autoAdvance : true,
      defaultVoice: parsed.defaultVoice ?? "Kore",
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePlayerPrefs(prefs: PlayerPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}
