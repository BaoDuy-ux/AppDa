import crypto from "node:crypto";
import { getBucket } from "./client.js";

const UPLOAD_TIMEOUT_MS = 8_000;

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    })
  ]);
}

export async function uploadImage(fileBuffer, contentType = "image/jpeg") {
  const bucket = getBucket();
  const filename = `scans/${crypto.randomUUID()}.jpg`;
  const file = bucket.file(filename);

  await file.save(fileBuffer, {
    metadata: { contentType }
  });

  await file.makePublic();
  return file.publicUrl();
}

export async function uploadImageIfConfigured(fileBuffer, contentType = "image/jpeg") {
  try {
    return await withTimeout(
      uploadImage(fileBuffer, contentType),
      UPLOAD_TIMEOUT_MS,
      "Storage upload"
    );
  } catch (error) {
    console.warn("[Storage] Upload skipped:", error.message);
    return null;
  }
}
