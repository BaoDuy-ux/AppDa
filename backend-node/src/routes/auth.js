import express from "express";
import { verifyFirebaseToken } from "../middleware/auth.js";
import {
  deleteUserData,
  getFavoriteProductIds,
  getUserProfile,
  setFavoriteProductIds,
  updateUserProfile
} from "../firebase/firestore.js";
import { admin } from "../firebase/client.js";

export const authRouter = express.Router();

authRouter.get("/me", verifyFirebaseToken, async (req, res, next) => {
  try {
    const uid = req.user.uid;
    let profile = await getUserProfile(uid);

    if (!profile) {
      profile = {
        uid,
        name: req.user.name ?? "",
        email: req.user.email ?? "",
        favoriteProductIds: []
      };
      await updateUserProfile(uid, profile);
    }

    const favoriteProductIds = await getFavoriteProductIds(uid);

    return res.json({
      ...profile,
      uid,
      favoriteProductIds
    });
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/profile", verifyFirebaseToken, async (req, res, next) => {
  try {
    const uid = req.user.uid;
    const allowedFields = ["name", "skinType", "settings"];
    const updateData = Object.fromEntries(
      Object.entries(req.body ?? {}).filter(([key, value]) => allowedFields.includes(key) && value !== undefined)
    );

    await updateUserProfile(uid, updateData);
    const profile = await getUserProfile(uid);
    const favoriteProductIds = await getFavoriteProductIds(uid);
    return res.json({ ...profile, uid, favoriteProductIds });
  } catch (error) {
    return next(error);
  }
});

authRouter.get("/favorites", verifyFirebaseToken, async (req, res, next) => {
  try {
    const favoriteProductIds = await getFavoriteProductIds(req.user.uid);
    return res.json({ favoriteProductIds });
  } catch (error) {
    return next(error);
  }
});

authRouter.put("/favorites", verifyFirebaseToken, async (req, res, next) => {
  try {
    const incoming = req.body?.favoriteProductIds;
    if (!Array.isArray(incoming)) {
      return res.status(400).json({ detail: "favoriteProductIds phai la mang so nguyen" });
    }

    const favoriteProductIds = incoming
      .map((value) => Number.parseInt(String(value), 10))
      .filter((value) => Number.isFinite(value));

    await setFavoriteProductIds(req.user.uid, favoriteProductIds);
    return res.json({ favoriteProductIds });
  } catch (error) {
    return next(error);
  }
});

authRouter.delete("/account", verifyFirebaseToken, async (req, res, next) => {
  try {
    const uid = req.user.uid;
    await deleteUserData(uid);
    await admin.auth().deleteUser(uid);
    return res.json({ status: "deleted" });
  } catch (error) {
    return next(error);
  }
});
