import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import { settings } from "../src/config.js";

const client = new GoogleGenAI({ apiKey: settings.geminiApiKey });
const jpeg = Buffer.from(
  "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDAREAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=",
  "base64"
);

const models = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-2.0-flash",
  "gemini-flash-latest"
];

for (const model of models) {
  try {
    const response = await client.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            { text: 'Return JSON only: {"score":42}' },
            { inlineData: { mimeType: "image/jpeg", data: jpeg.toString("base64") } }
          ]
        }
      ]
    });
    console.log(model, "OK", (response.text ?? "").replace(/\s+/g, " ").slice(0, 60));
  } catch (error) {
    const msg = (error.message ?? String(error)).slice(0, 100);
    console.log(model, "FAIL", error.status ?? "", msg);
  }
}
