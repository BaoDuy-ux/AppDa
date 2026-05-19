import express from "express";
import multer from "multer";
import { createRateLimiter } from "../middleware/rateLimit.js";
import { verifyFirebaseToken } from "../middleware/auth.js";
import { deleteScan, getScanById, getScanHistory, saveScan } from "../firebase/firestore.js";
import { uploadImageIfConfigured } from "../firebase/storage.js";
import { analyzeSkinImage } from "../services/skinAnalyzer.js";
import { notifyProductRecommendation, notifyScanComplete } from "../services/notificationService.js";
import { recommendForConditions } from "../services/productRecommender.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

export const scanRouter = express.Router();

const analyzeLimiter = createRateLimiter({ max: 20, windowMs: 60 * 60 * 1000, keyPrefix: "scan" });

scanRouter.post("/analyze", analyzeLimiter, verifyFirebaseToken, upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ detail: "File la bat buoc" });
    }

    if (!req.file.mimetype.startsWith("image/")) {
      return res.status(400).json({ detail: "File phai la anh (image/*)" });
    }

    const uid = req.user.uid;
    const analysis = await analyzeSkinImage(req.file.buffer, req.file.mimetype);
    const imageUrl = await uploadImageIfConfigured(req.file.buffer, req.file.mimetype);
    const now = Date.now();

    const scanData = {
      dateMillis: now,
      imageUrl,
      type: "Phan tich da mat",
      score: analysis.score,
      skinAge: analysis.skinAge,
      skinType: analysis.skinType,
      metrics: analysis.metrics,
      conditions: analysis.conditions ?? [],
      recommendations: analysis.recommendations ?? [],
      usedFallback: analysis.usedFallback ?? false,
      fallbackReason: analysis.fallbackReason ?? null
    };

    const scanId = await saveScan(uid, scanData);
    const savedScan = { ...scanData, id: scanId };

    try {
      await notifyScanComplete(uid, savedScan);
      const conditionNames = (scanData.conditions ?? []).map((condition) => condition.name ?? "");
      const recommended = recommendForConditions(conditionNames);
      if (recommended.length > 0) {
        await notifyProductRecommendation(uid, Math.min(recommended.length, 5));
      }
    } catch (notifyError) {
      console.warn("[Scan] Notifications skipped:", notifyError.message);
    }

    return res.json(savedScan);
  } catch (error) {
    return next(error);
  }
});

scanRouter.get("/history", verifyFirebaseToken, async (req, res, next) => {
  try {
    const scans = await getScanHistory(req.user.uid);
    return res.json({ scans, total: scans.length });
  } catch (error) {
    return next(error);
  }
});

scanRouter.get("/:scanId", verifyFirebaseToken, async (req, res, next) => {
  try {
    const scan = await getScanById(req.user.uid, req.params.scanId);

    if (!scan) {
      return res.status(404).json({ detail: "Scan khong ton tai" });
    }

    return res.json(scan);
  } catch (error) {
    return next(error);
  }
});

scanRouter.delete("/:scanId", verifyFirebaseToken, async (req, res, next) => {
  try {
    const deleted = await deleteScan(req.user.uid, req.params.scanId);
    if (!deleted) {
      return res.status(404).json({ detail: "Scan khong ton tai" });
    }
    return res.json({ status: "deleted", scanId: req.params.scanId });
  } catch (error) {
    return next(error);
  }
});
