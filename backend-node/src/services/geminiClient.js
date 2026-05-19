import { GoogleGenAI } from "@google/genai";
import { settings } from "../config.js";

const DEFAULT_MODEL_CHAIN = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-flash-latest"
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function errorCode(error) {
  const direct = error?.status ?? error?.code;
  if (typeof direct === "number") {
    return direct;
  }

  const message = String(error?.message ?? "");
  const match = message.match(/"code":(\d+)/);
  return match ? Number.parseInt(match[1], 10) : null;
}

function errorMessage(error) {
  return String(error?.message ?? error ?? "");
}

function isRetryable(error) {
  const code = errorCode(error);
  const message = errorMessage(error);
  return code === 503 || message.includes("high demand") || message.includes("UNAVAILABLE");
}

function isTryNextModel(error) {
  const code = errorCode(error);
  const message = errorMessage(error);
  return (
    code === 429 ||
    code === 404 ||
    code === 503 ||
    message.includes("NOT_FOUND") ||
    message.includes("quota") ||
    message.includes("high demand")
  );
}

export function getGeminiClient() {
  if (!settings.geminiApiKey) {
    return null;
  }
  return new GoogleGenAI({ apiKey: settings.geminiApiKey });
}

export function getGeminiModelCandidates() {
  const configured = [settings.geminiModel, ...settings.geminiModelFallbacks].filter(Boolean);
  return [...new Set([...configured, ...DEFAULT_MODEL_CHAIN])];
}

export async function generateContentWithFallback({ contents }) {
  const client = getGeminiClient();
  if (!client) {
    return { client: null, response: null, model: null };
  }

  let lastError = null;

  for (const model of getGeminiModelCandidates()) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await client.models.generateContent({ model, contents });
        if (settings.debug && model !== settings.geminiModel) {
          console.log(`[Gemini] Used fallback model: ${model}`);
        }
        return { client, response, model };
      } catch (error) {
        lastError = error;
        if (settings.debug) {
          console.warn(
            `[Gemini] ${model} failed (attempt ${attempt + 1}):`,
            errorMessage(error).slice(0, 200)
          );
        }
        if (isRetryable(error) && attempt === 0) {
          await sleep(1200);
          continue;
        }
        if (isTryNextModel(error)) {
          break;
        }
        throw error;
      }
    }
  }

  throw lastError ?? new Error("All Gemini models failed");
}
