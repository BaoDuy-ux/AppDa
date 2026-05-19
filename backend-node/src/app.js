import cors from "cors";
import express from "express";
import { getConfigStatus } from "./config.js";
import { getFirebaseStatus, pingFirestore } from "./firebase/client.js";
import { createRateLimiter } from "./middleware/rateLimit.js";
import { authRouter } from "./routes/auth.js";
import { chatRouter } from "./routes/chat.js";
import { notificationsRouter } from "./routes/notifications.js";
import { productsRouter } from "./routes/products.js";
import { scanRouter } from "./routes/scan.js";

export const app = express();

const generalLimiter = createRateLimiter({ max: 200, windowMs: 15 * 60 * 1000 });

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(generalLimiter);

app.get("/", (_req, res) => {
  res.json({ status: "ok", service: "DermaScan API", version: "1.1.0" });
});

app.get("/health/basic", async (_req, res) => {
  let firestoreOk = false;
  let firestoreError = null;

  try {
    await pingFirestore();
    firestoreOk = true;
  } catch (error) {
    firestoreError = error?.message ?? "unknown";
  }

  res.json({
    status: firestoreOk ? "ok" : "degraded",
    routes: {
      products: true,
      auth: true,
      scan: firestoreOk,
      chat: firestoreOk,
      notifications: firestoreOk
    },
    config: {
      ...getConfigStatus(),
      ...getFirebaseStatus(),
      firestoreOk
    },
    firestoreError,
    notes: {
      storageOptionalForScan: true,
      firestoreRequiredForScan: true
    }
  });
});

app.use("/api/auth", authRouter);
app.use("/api/scan", scanRouter);
app.use("/api/chat", chatRouter);
app.use("/api/products", productsRouter);
app.use("/api/notifications", notificationsRouter);

function formatApiError(error) {
  const message = error?.message ?? "Internal server error";

  if (message.includes("NOT_FOUND")) {
    return {
      status: 503,
      detail:
        "Firestore database chua ton tai. Firebase Console → dermascan-8853e → Firestore Database → Create database (Standard, Native mode). Doi 2-5 phut roi thu lai."
    };
  }

  if (message.includes("Firestore API has not been used") || message.includes("PERMISSION_DENIED")) {
    return {
      status: 503,
      detail:
        "Firestore chua bat tren project dermascan-8853e. Vao Firebase Console → Firestore Database → Create database, hoac bat API Firestore tren Google Cloud."
    };
  }

  if (message.includes("Firebase Storage bucket is not configured")) {
    return { status: 503, detail: message };
  }

  return { status: 500, detail: message };
}

app.use((error, _req, res, _next) => {
  if (error?.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ detail: "Anh qua lon (toi da 10MB)" });
  }

  const formatted = formatApiError(error);
  return res.status(formatted.status).json({ detail: formatted.detail });
});
