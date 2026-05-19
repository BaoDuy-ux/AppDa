import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import { settings } from "../src/config.js";

const client = new GoogleGenAI({ apiKey: settings.geminiApiKey });
const pager = await client.models.list();
for await (const model of pager) {
  const name = model.name ?? "";
  if (name.includes("flash") || name.includes("Flash")) {
    console.log(name);
  }
}
