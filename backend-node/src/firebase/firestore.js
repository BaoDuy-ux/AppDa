import { admin, getDb } from "./client.js";

export async function saveScan(uid, scanData) {
  const db = getDb();
  const docRef = db.collection("users").doc(uid).collection("scans").doc();
  const payload = { ...scanData, id: docRef.id };
  await docRef.set(payload);
  return docRef.id;
}

export async function getScanHistory(uid) {
  const db = getDb();
  const snapshot = await db
    .collection("users")
    .doc(uid)
    .collection("scans")
    .orderBy("dateMillis", "desc")
    .get();

  return snapshot.docs.map((doc) => doc.data());
}

export async function getScanById(uid, scanId) {
  const db = getDb();
  const doc = await db.collection("users").doc(uid).collection("scans").doc(scanId).get();
  return doc.exists ? doc.data() : null;
}

export async function deleteScan(uid, scanId) {
  const db = getDb();
  const ref = db.collection("users").doc(uid).collection("scans").doc(scanId);
  const doc = await ref.get();
  if (!doc.exists) {
    return false;
  }
  await ref.delete();
  return true;
}

export async function saveChatMessage(uid, chatId, message) {
  const db = getDb();
  await db.collection("users").doc(uid).collection("chats").doc(chatId).set(
    {
      messages: admin.firestore.FieldValue.arrayUnion(message),
      lastTimestamp: message.timestamp
    },
    { merge: true }
  );
}

export async function getUserProfile(uid) {
  const db = getDb();
  const doc = await db.collection("users").doc(uid).get();
  return doc.exists ? doc.data() : null;
}

export async function updateUserProfile(uid, data) {
  const db = getDb();
  await db.collection("users").doc(uid).set(data, { merge: true });
}

export async function getFavoriteProductIds(uid) {
  const profile = await getUserProfile(uid);
  return Array.isArray(profile?.favoriteProductIds) ? profile.favoriteProductIds : [];
}

export async function setFavoriteProductIds(uid, productIds) {
  await updateUserProfile(uid, { favoriteProductIds: productIds });
}

export async function getChatHistory(uid) {
  const db = getDb();
  const snapshot = await db.collection("users").doc(uid).collection("chats").get();
  return snapshot.docs.map((doc) => ({
    chatId: doc.id,
    messages: doc.data().messages ?? [],
    lastTimestamp: doc.data().lastTimestamp ?? (doc.data().messages ?? []).at(-1)?.timestamp ?? 0
  }));
}

export async function getChatMessages(uid, chatId) {
  const db = getDb();
  const doc = await db.collection("users").doc(uid).collection("chats").doc(chatId).get();
  return doc.exists ? (doc.data().messages ?? []) : [];
}

export async function createNotification(uid, notification) {
  const db = getDb();
  const docRef = db.collection("users").doc(uid).collection("notifications").doc();
  const now = Date.now();
  const payload = {
    id: docRef.id,
    title: notification.title,
    message: notification.message,
    type: notification.type ?? "general",
    relatedId: notification.relatedId ?? null,
    read: notification.read ?? false,
    createdAt: now
  };
  await docRef.set(payload);
  return payload;
}

export async function getNotifications(uid) {
  const db = getDb();
  const snapshot = await db
    .collection("users")
    .doc(uid)
    .collection("notifications")
    .orderBy("createdAt", "desc")
    .limit(50)
    .get();

  return snapshot.docs.map((doc) => doc.data());
}

export async function markAllNotificationsRead(uid) {
  const db = getDb();
  const snapshot = await db.collection("users").doc(uid).collection("notifications").where("read", "==", false).get();

  if (snapshot.empty) {
    return;
  }

  const batch = db.batch();
  snapshot.docs.forEach((doc) => {
    batch.update(doc.ref, { read: true });
  });
  await batch.commit();
}

export async function markNotificationRead(uid, notificationId) {
  const db = getDb();
  const ref = db.collection("users").doc(uid).collection("notifications").doc(notificationId);
  const doc = await ref.get();
  if (!doc.exists) {
    return null;
  }
  await ref.update({ read: true });
  return { ...doc.data(), read: true };
}

export async function deleteUserData(uid) {
  const db = getDb();

  async function deleteCollection(path) {
    const snapshot = await db.collection(path).get();
    if (snapshot.empty) {
      return;
    }
    const batch = db.batch();
    snapshot.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }

  await deleteCollection(`users/${uid}/scans`);
  await deleteCollection(`users/${uid}/chats`);
  await deleteCollection(`users/${uid}/notifications`);
  await db.collection("users").doc(uid).delete();
}
