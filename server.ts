import "dotenv/config";
import express, { type Request, type Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";

const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

const ALLOWED_VOICES = new Set(["Kore", "Puck", "Charon", "Fenrir", "Zephyr"]);
const MAX_TTS_CHARS = 5500;
const MAX_PREPARE_CHARS = 45000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Audio transcription and TTS require v1beta (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

interface SpeakerLine {
  speaker: string;
  text: string;
}

function normalizeVoice(raw: unknown, fallback: string): string {
  if (typeof raw === "string" && ALLOWED_VOICES.has(raw)) {
    return raw;
  }
  return fallback;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message:
        "Gemini API key is not configured. Please check your key in the Settings > Secrets panel.",
    };
  }
  if (lower.includes("api_key_invalid") || lower.includes("permission_denied") || lower.includes("403")) {
    return {
      status: 403,
      message:
        "The Gemini API key was rejected or lacks permission. Please verify your key in Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    return {
      status: 429,
      message:
        "Audio generation quota was reached. Please wait a moment and try again, or upgrade your key in Settings > Secrets.",
    };
  }
  if (lower.includes("not_found") || lower.includes("404")) {
    return {
      status: 404,
      message:
        "The selected Gemini speech model was not found on this API endpoint. Please try again.",
    };
  }
  return {
    status: 502,
    message: rawMessage || "Audio generation failed upstream. Please try again.",
  };
}

function parseDialogueLines(rawText: string, hostA: string, hostB: string): SpeakerLine[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const parsed: SpeakerLine[] = [];
  const labelPattern = /^([A-Za-z][A-Za-z\s]{0,20}):\s*(.+)$/;

  for (const line of lines) {
    const match = line.match(labelPattern);
    if (match) {
      const candidate = match[1].trim();
      const body = match[2].trim();
      if (body) {
        const speaker =
          candidate.toLowerCase() === hostB.toLowerCase()
            ? hostB
            : candidate.toLowerCase() === hostA.toLowerCase()
              ? hostA
              : parsed.length % 2 === 0
                ? hostA
                : hostB;
        parsed.push({ speaker, text: body });
        continue;
      }
    }
    if (parsed.length > 0) {
      parsed[parsed.length - 1].text += ` ${line}`;
    } else {
      parsed.push({ speaker: hostA, text: line });
    }
  }

  return parsed.slice(0, 60);
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      const retryable = msg.includes("503") || msg.includes("500") || msg.includes("timeout") || msg.includes("econnreset");
      if (!retryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

const app = express();
app.use(express.json({ limit: "10mb" }));

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({
    ok: true,
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.post("/api/script/prepare", async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const rawText = typeof body.text === "string" ? body.text.trim() : "";
    const providedTitle = typeof body.title === "string" ? body.title.trim() : "";
    const category = typeof body.category === "string" ? body.category.trim() : "Article";
    const format = body.format === "dialogue" ? "dialogue" : "single";
    const scriptMode =
      body.scriptMode === "deep" || body.scriptMode === "verbatim" ? body.scriptMode : "brief";
    const style = typeof body.style === "string" ? body.style.trim() : "Calm editorial";

    if (rawText.length < 40) {
      res.status(400).json({ error: "Please paste at least 40 characters of article text or notes." });
      return;
    }

    if (rawText.length > MAX_PREPARE_CHARS) {
      res.status(400).json({
        error: `Input exceeds ${MAX_PREPARE_CHARS.toLocaleString()} characters. Please trim it slightly and try again.`,
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          "Gemini API key is not configured. Please check your key in the Settings > Secrets panel.",
      });
      return;
    }

    const targetWords =
      scriptMode === "deep"
        ? "650 to 800 words (around 4.5 to 5 minutes spoken)"
        : scriptMode === "brief"
          ? "260 to 360 words (around 2 minutes spoken)"
          : "Keep all key substance accurately while polishing phrasing for natural spoken narration, staying under 750 words so it fits cleanly in one audio track.";

    const systemInstruction =
      format === "dialogue"
        ? [
            "You are an editorial audio producer creating a two-host morning commute briefing script.",
            "Write a natural, grounded, insightful conversation between two hosts named Alex and Sam.",
            "Never use markdown syntax, bullet lists, stage directions, emojis, or URLs.",
            "Keep sentences crisp and easy to follow while walking or riding transit.",
            "Alternate turns naturally using Alex and Sam without robotic filler.",
            `Target length: ${targetWords}.`,
            `Tone direction: ${style}.`,
          ].join(" ")
        : [
            "You are an editorial audio producer turning pasted long-form articles or messy research notes into a calm, natural-sounding single-narrator morning commute briefing.",
            "Write directly for the ear: smooth transitions, clear attributions, no markdown symbols, no URLs, no footnote markers, no bullet lists.",
            "Separate the script into 3 to 5 clear spoken paragraphs separated by blank lines so listeners can scan and jump between sections.",
            `Target length: ${targetWords}.`,
            `Tone direction: ${style}.`,
          ].join(" ");

    const userPrompt = [
      providedTitle ? `Suggested title: ${providedTitle}` : "No title provided — infer a crisp editorial title (max 10 words).",
      `Source type: ${category}`,
      "",
      "Source material:",
      rawText,
    ].join("\n");

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: "gemini-helium",
        system_instruction: systemInstruction,
        input: userPrompt,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              title: { type: "string", description: "Crisp editorial briefing title, 3 to 10 words." },
              summary: {
                type: "string",
                description: "One-sentence summary of what the listener will learn.",
              },
              script: {
                type: "string",
                description:
                  "Complete spoken script ready for text-to-speech. Plain prose paragraphs separated by blank lines.",
              },
              dialogueLines: {
                type: "array",
                description: "Populated only for two-host dialogue scripts.",
                items: {
                  type: "object",
                  properties: {
                    speaker: { type: "string", description: "Either Alex or Sam." },
                    text: { type: "string", description: "Natural spoken line for this host." },
                  },
                  required: ["speaker", "text"],
                },
              },
              chapterTitles: {
                type: "array",
                description: "Short 2 to 5 word heading for each paragraph/section of the briefing.",
                items: { type: "string" },
              },
            },
            required: ["title", "summary", "script", "chapterTitles"],
          },
        },
      }),
    );

    const output = interaction.output_text?.trim();
    if (!output) {
      res.status(502).json({ error: "No script content was returned. Please try again." });
      return;
    }

    const parsed = JSON.parse(output) as {
      title?: string;
      summary?: string;
      script?: string;
      dialogueLines?: Array<{ speaker: string; text: string }>;
      chapterTitles?: string[];
    };

    const cleanedDialogue =
      format === "dialogue" && Array.isArray(parsed.dialogueLines) && parsed.dialogueLines.length > 0
        ? parsed.dialogueLines
            .filter((item) => item && typeof item.text === "string" && item.text.trim().length > 0)
            .map((item, idx) => ({
              speaker:
                item.speaker?.trim().toLowerCase() === "sam"
                  ? "Sam"
                  : item.speaker?.trim().toLowerCase() === "alex"
                    ? "Alex"
                    : idx % 2 === 0
                      ? "Alex"
                      : "Sam",
              text: item.text.trim(),
            }))
        : undefined;

    const finalScript =
      cleanedDialogue && cleanedDialogue.length > 0
        ? cleanedDialogue.map((l) => `${l.speaker}: ${l.text}`).join("\n\n")
        : typeof parsed.script === "string"
          ? parsed.script.trim()
          : "";

    if (!finalScript) {
      res.status(502).json({ error: "Prepared script was empty. Please try again." });
      return;
    }

    res.json({
      title: (providedTitle || parsed.title || "Commute Briefing").trim(),
      summary: typeof parsed.summary === "string" ? parsed.summary.trim() : "",
      script: finalScript,
      dialogueLines: cleanedDialogue,
      chapterTitles: Array.isArray(parsed.chapterTitles)
        ? parsed.chapterTitles.filter((t) => typeof t === "string" && t.trim().length > 0)
        : [],
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post("/api/tts", async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const format = body.format === "dialogue" ? "dialogue" : "single";
    const voice = normalizeVoice(body.voice, "Kore");
    const secondaryVoice = normalizeVoice(body.secondaryVoice, voice === "Puck" ? "Kore" : "Puck");
    const style =
      typeof body.style === "string" && body.style.trim().length > 0
        ? body.style.trim().slice(0, 140)
        : "Calm, clear, articulate morning editorial narrator";

    if (!text) {
      res.status(400).json({ error: "No narration text was provided." });
      return;
    }

    if (text.length > MAX_TTS_CHARS) {
      res.status(400).json({
        error: `Narration text is too long for a single audio track (${text.length.toLocaleString()} / ${MAX_TTS_CHARS.toLocaleString()} characters). Use Commute Summary mode to condense it.`,
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          "Gemini API key is not configured. Please check your key in the Settings > Secrets panel.",
      });
      return;
    }

    let interaction;

    if (format === "dialogue") {
      const hostA = "Alex";
      const hostB = "Sam";
      const rawLines: SpeakerLine[] = Array.isArray(body.dialogueLines)
        ? body.dialogueLines
            .filter(
              (item: unknown): item is SpeakerLine =>
                Boolean(item) &&
                typeof (item as SpeakerLine).speaker === "string" &&
                typeof (item as SpeakerLine).text === "string" &&
                (item as SpeakerLine).text.trim().length > 0,
            )
            .map((item: SpeakerLine) => ({
              speaker: item.speaker.trim().toLowerCase() === "sam" ? hostB : hostA,
              text: item.text.trim(),
            }))
        : parseDialogueLines(text, hostA, hostB);

      if (rawLines.length === 0) {
        res.status(400).json({ error: "No dialogue lines were found to synthesize." });
        return;
      }

      const inputBlocks = rawLines.map((line) => ({
        type: "text" as const,
        text: `${line.speaker}: ${line.text}`,
        annotations: [
          {
            type: "speech_metadata" as const,
            speaker: line.speaker,
            style:
              line.speaker === hostA
                ? `${style}, warm engaged host`
                : `${style}, curious articulate co-host`,
          },
        ],
      }));

      interaction = await withRetry(() =>
        audioAi.interactions.create({
          model: "gemini-3.8-flash-tts",
          input: inputBlocks,
          response_format: { type: "audio" },
          generation_config: {
            speech_config: {
              speakers: [
                { speaker: hostA, voice },
                { speaker: hostB, voice: secondaryVoice },
              ],
            },
          },
          store: false,
        }),
      );
    } else {
      interaction = await withRetry(() =>
        audioAi.interactions.create({
          model: "gemini-3.8-flash-lite-tts",
          input: [
            {
              type: "text",
              text,
              annotations: [
                {
                  type: "speech_metadata",
                  style,
                },
              ],
            },
          ],
          response_format: { type: "audio" },
          generation_config: {
            speech_config: [
              {
                language: "en-US",
                voice,
              },
            ],
          },
          store: false,
        }),
      );
    }

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({
        error: "Gemini speech generation returned no audio data. Please try again.",
      });
      return;
    }

    // Unary default is a complete WAV file (RIFF header, 24kHz, mono, 16-bit).
    // Do NOT add a WAV header.
    const wavBuffer = Buffer.from(audio.data, "base64");
    res.setHeader("Content-Type", "audio/wav");
    res.setHeader("Content-Length", String(wavBuffer.length));
    res.setHeader("Cache-Control", "no-store");
    res.status(200).send(wavBuffer);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";

  if (isProd) {
    const distPath = path.resolve("dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response, next) => {
      if (req.path.startsWith("/api/")) {
        next();
        return;
      }
      const indexFile = path.join(distPath, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build not found.");
      }
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`Wayfare server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start Wayfare server:", err);
  process.exit(1);
});
