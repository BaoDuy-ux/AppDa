import { createNotification, markAllNotificationsRead } from "../firebase/firestore.js";

export async function notifyScanComplete(uid, scan) {
  const score = scan.score ?? 0;
  const title = "Phan tich da hoan tat";
  const message =
    score >= 80
      ? `Diem da cua ban la ${score}/100. Lan da dang rat tot!`
      : `Diem da cua ban la ${score}/100. Xem bao cao chi tiet va loi khuyen tu AI.`;

  return createNotification(uid, {
    title,
    message,
    type: "scan_complete",
    relatedId: scan.id ?? null,
    read: false
  });
}

export async function notifyProductRecommendation(uid, count) {
  return createNotification(uid, {
    title: "Goi y san pham moi",
    message: `Co ${count} san pham phu hop voi ket qua quet gan nhat cua ban.`,
    type: "product_recommendation",
    read: false
  });
}

export async function notifyChatReply(uid, preview) {
  const text = preview.length > 80 ? `${preview.slice(0, 77)}...` : preview;
  return createNotification(uid, {
    title: "Tro ly AI da tra loi",
    message: text,
    type: "chat_reply",
    read: false
  });
}

export { markAllNotificationsRead };
