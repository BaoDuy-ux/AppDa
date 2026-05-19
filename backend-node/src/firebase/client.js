import fs from "node:fs";
import path from "node:path";
import admin from "firebase-admin";
import { getFirestore } from "firebase-admin/firestore";
import { getConfigStatus, settings } from "../config.js";

let initialized = false;
let dbInstance = null;
let resolvedFirestoreDatabaseId = null;

function getDatabaseIdCandidates() {
  const configured = settings.firestoreDatabaseId;
  if (configured === "(default)") {
    return ["(default)", "default"];
  }
  if (configured === "default") {
    return ["default", "(default)"];
  }
  return [configured];
}

function createFirestore(databaseId) {
  return getFirestore(admin.app(), databaseId);
}

export function initFirebase() {
  if (initialized) {
    return;
  }

  const serviceAccountPath = path.join(settings.projectRoot, settings.firebaseServiceAccount);
  const appOptions = {};

  if (settings.firebaseStorageBucket) {
    appOptions.storageBucket = settings.firebaseStorageBucket;
  }

  if (fs.existsSync(serviceAccountPath)) {
    const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf8"));
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: serviceAccount.project_id,
      ...appOptions
    });
  } else {
    console.warn(
      `[Firebase] Missing ${serviceAccountPath}. API auth will return 401. ` +
        "Download service account JSON from Firebase Console (dermascan-8853e) → Service accounts → Generate new private key."
    );
    admin.initializeApp(appOptions);
  }

  initialized = true;
}

export function getDb() {
  initFirebase();
  if (!dbInstance) {
    const databaseId = resolvedFirestoreDatabaseId ?? settings.firestoreDatabaseId;
    dbInstance = createFirestore(databaseId);
  }
  return dbInstance;
}

export async function pingFirestore() {
  initFirebase();
  let lastError = null;

  for (const databaseId of getDatabaseIdCandidates()) {
    try {
      const db = createFirestore(databaseId);
      const ref = db.collection("_health").doc("ping");
      await ref.set({ at: Date.now() });
      await ref.delete();
      dbInstance = db;
      resolvedFirestoreDatabaseId = databaseId;
      if (databaseId !== settings.firestoreDatabaseId) {
        console.warn(
          `[Firebase] Database "${settings.firestoreDatabaseId}" not found; using "${databaseId}". ` +
            `Set FIRESTORE_DATABASE_ID=${databaseId} in .env (Enterprise edition uses "default").`
        );
      }
      return true;
    } catch (error) {
      lastError = error;
      const message = String(error?.message ?? "");
      const notFound = error?.code === 5 || message.includes("NOT_FOUND");
      if (!notFound) {
        throw error;
      }
    }
  }

  throw lastError ?? new Error("Firestore database not found");
}

export function getBucket() {
  initFirebase();
  if (!settings.firebaseStorageBucket) {
    throw new Error("Firebase Storage bucket is not configured. Set FIREBASE_STORAGE_BUCKET in .env.");
  }
  return admin.storage().bucket();
}

export { admin };

export function getFirebaseStatus() {
  const config = getConfigStatus();
  return {
    serviceAccountConfigured: config.firebaseServiceAccountExists,
    storageBucketConfigured: config.firebaseStorageBucketConfigured,
    firestoreDatabaseId: resolvedFirestoreDatabaseId ?? config.firestoreDatabaseId,
    firestoreDatabaseIdConfigured: config.firestoreDatabaseId
  };
}
