import admin from "firebase-admin";
import { getFirestore } from "firebase-admin/firestore";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const sa = JSON.parse(
  fs.readFileSync(path.join(root, "firebase-service-account.json"), "utf8")
);
admin.initializeApp({
  credential: admin.credential.cert(sa),
  projectId: sa.project_id
});

async function tryDb(label, db) {
  try {
    const ref = db.collection("_health").doc("ping");
    await ref.set({ at: Date.now() });
    await ref.delete();
    console.log(`${label}: OK`);
    return true;
  } catch (e) {
    console.log(`${label}: FAIL`, e.code, (e.message ?? "").slice(0, 200));
    return false;
  }
}

const app = admin.app();
await tryDb("getFirestore() default", getFirestore(app));
await tryDb("getFirestore (default)", getFirestore(app, "(default)"));
await tryDb("admin.firestore()", admin.firestore());
