import express from "express";
import { verifyFirebaseToken } from "../middleware/auth.js";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead
} from "../firebase/firestore.js";

export const notificationsRouter = express.Router();

notificationsRouter.get("/", verifyFirebaseToken, async (req, res, next) => {
  try {
    const notifications = await getNotifications(req.user.uid);
    const unread = notifications.filter((item) => !item.read).length;
    return res.json({ notifications, total: notifications.length, unread });
  } catch (error) {
    return next(error);
  }
});

notificationsRouter.post("/read-all", verifyFirebaseToken, async (req, res, next) => {
  try {
    await markAllNotificationsRead(req.user.uid);
    return res.json({ status: "ok" });
  } catch (error) {
    return next(error);
  }
});

notificationsRouter.post("/:notificationId/read", verifyFirebaseToken, async (req, res, next) => {
  try {
    const updated = await markNotificationRead(req.user.uid, req.params.notificationId);
    if (!updated) {
      return res.status(404).json({ detail: "Thong bao khong ton tai" });
    }
    return res.json(updated);
  } catch (error) {
    return next(error);
  }
});
