import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import { settings } from "../src/config.js";

const apiKey = settings.geminiApiKey;
console.log("geminiConfigured:", apiKey.length > 0, "keyLength:", apiKey.length);

if (!apiKey) {
  console.log("No GEMINI_API_KEY");
  process.exit(1);
}

const client = new GoogleGenAI({ apiKey });

const models = ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-1.5-flash"];

for (const model of models) {
  try {
    const response = await client.models.generateContent({
      model,
      contents: [{ role: "user", parts: [{ text: "Say hello in one word." }] }]
    });
    console.log(model, "OK:", (response.text ?? "").trim().slice(0, 50));
  } catch (error) {
    console.log(model, "FAIL:", error.status ?? error.code, (error.message ?? String(error)).slice(0, 200));
  }
}

// Tiny 1x1 JPEG for vision test
const jpeg = Buffer.from(
  "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDAREAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=",
  "base64"
);

try {
  const response = await client.models.generateContent({
    model: settings.geminiModel ?? "gemini-2.5-flash",
    contents: [
      {
        role: "user",
        parts: [
          { text: 'Return JSON only: {"score":50}' },
          { inlineData: { mimeType: "image/jpeg", data: jpeg.toString("base64") } }
        ]
      }
    ]
  });
  const text = response.text ?? "";
  console.log("vision OK:", text.slice(0, 100) || "(empty text)", "candidates:", response.candidates?.length);
} catch (error) {
  console.log("vision FAIL:", error.status ?? error.code, (error.message ?? String(error)).slice(0, 300));
}

try {
  const { analyzeSkinImage } = await import("../src/services/skinAnalyzer.js");
  const jpeg = Buffer.from(
    "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDAREAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=",
    "base64"
  );
  const result = await analyzeSkinImage(jpeg, "image/jpeg");
  console.log("analyzeSkinImage:", { usedFallback: result.usedFallback, fallbackReason: result.fallbackReason?.slice(0, 120), score: result.score });
} catch (error) {
  console.log("analyzeSkinImage error:", error.message);
}
