import { settings } from "../config.js";
import { generateContentWithFallback } from "./geminiClient.js";
import { FALLBACK_ANALYSIS, normalizeAnalysis } from "./skinAnalysisSchema.js";

export { normalizeAnalysis };

const ANALYSIS_PROMPT = `
You are a dermatology AI assistant. Analyze the provided skin image and return a JSON response with the following structure:

{
  "score": <int 0-100, overall skin health score>,
  "skinAge": <int, estimated skin age in years>,
  "skinType": "<Oily | Dry | Combination | Normal | Sensitive>",
  "metrics": {
    "acne": <int 0-100, higher is healthier/less issue>,
    "wrinkles": <int 0-100>,
    "hydration": <int 0-100>,
    "texture": <int 0-100>,
    "pores": <int 0-100>,
    "spots": <int 0-100>
  },
  "conditions": [
    {
      "name": "<condition name, e.g. Acne, Dark Spots, Fine Lines, Dryness, Redness>",
      "severity": "<Low | Moderate | High>",
      "confidence": <int 0-100>
    }
  ],
  "recommendations": [
    "<actionable skincare recommendation 1>",
    "<actionable skincare recommendation 2>",
    "<actionable skincare recommendation 3>"
  ]
}

Rules:
- Detect at least 2-5 skin conditions
- Score reflects overall skin health (higher = healthier)
- Metrics should align logically with detected conditions
- Provide 3-5 practical, specific recommendations
- Be professional but accessible
- Return ONLY valid JSON, no markdown or extra text
- Write skinType, condition names, severity labels, and recommendations in Vietnamese

IMPORTANT: This is for educational purposes only. Always recommend consulting a dermatologist for medical advice.
`;

function stripMarkdownFence(text) {
  const trimmed = text.trim();
  if (!trimmed.startsWith("```")) {
    return trimmed;
  }

  const withoutFirstFence = trimmed.slice(3);
  const withoutJsonLabel = withoutFirstFence.startsWith("json") ? withoutFirstFence.slice(4) : withoutFirstFence;
  const closingFenceIndex = withoutJsonLabel.lastIndexOf("```");
  return (closingFenceIndex >= 0 ? withoutJsonLabel.slice(0, closingFenceIndex) : withoutJsonLabel).trim();
}

function extractJsonObject(text) {
  const cleaned = stripMarkdownFence(text);
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return cleaned.slice(start, end + 1);
  }
  return cleaned;
}

export async function analyzeSkinImage(imageBuffer, mimeType = "image/jpeg") {
  try {
    const { client, response } = await generateContentWithFallback({
      contents: [
        {
          role: "user",
          parts: [
            { text: ANALYSIS_PROMPT },
            {
              inlineData: {
                mimeType,
                data: imageBuffer.toString("base64")
              }
            }
          ]
        }
      ]
    });

    if (!client || !response) {
      return { ...FALLBACK_ANALYSIS, usedFallback: true, fallbackReason: "missing_gemini_api_key" };
    }

    const text = extractJsonObject(response.text ?? "");
    const parsed = JSON.parse(text);
    return { ...normalizeAnalysis(parsed), usedFallback: false, fallbackReason: null };
  } catch (error) {
    const reason = errorMessage(error);
    if (settings.debug) {
      console.warn("[Gemini] Skin analysis failed:", reason.slice(0, 300));
    }
    return {
      ...FALLBACK_ANALYSIS,
      usedFallback: true,
      fallbackReason: reason
    };
  }
}

function errorMessage(error) {
  return String(error?.message ?? error ?? "analysis_failed");
}
