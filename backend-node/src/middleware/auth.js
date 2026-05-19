import fs from "node:fs";
import path from "node:path";
import { settings } from "../config.js";
import { admin, initFirebase } from "../firebase/client.js";

initFirebase();

function serviceAccountReady() {
  return fs.existsSync(path.join(settings.projectRoot, settings.firebaseServiceAccount));
}

export async function verifyFirebaseToken(req, res, next) {
  if (!serviceAccountReady()) {
    return res.status(503).json({
      detail:
        "Backend chua co firebase-service-account.json. Tai tu Firebase Console (dermascan-8853e) → Service accounts → Generate new private key."
    });
  }

  const authHeader = req.headers.authorization ?? "";

  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ detail: "Missing Bearer token" });
  }

  const token = authHeader.slice("Bearer ".length).trim();

  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    req.user = decodedToken;
    return next();
  } catch (error) {
    const hint =
      error.message?.includes("project") || error.message?.includes("credential")
        ? " Kiem tra firebase-service-account.json cung project dermascan-8853e voi google-services.json."
        : "";
    return res.status(401).json({ detail: `Loi xac thuc: ${error.message}${hint}` });
  }
}
