# DermaScan Node Backend

Node.js + Express API cho ứng dụng DermaScan Android.

## Setup

1. Copy `.env.example` → `.env`
2. Thêm `GEMINI_API_KEY`
3. Đặt Firebase Admin service account JSON tại đường dẫn `FIREBASE_SERVICE_ACCOUNT`
4. Cấu hình `FIREBASE_STORAGE_BUCKET` (khuyến nghị cho upload ảnh scan)
5. `npm install`
6. `npm run dev`

## Routes

| Method | Path | Mô tả |
|--------|------|--------|
| GET | `/` | Health |
| GET | `/health/basic` | Config + routes |
| GET | `/api/auth/me` | Profile + favorites |
| POST | `/api/auth/profile` | Cập nhật profile |
| GET/PUT | `/api/auth/favorites` | Danh sách yêu thích |
| DELETE | `/api/auth/account` | Xóa user + dữ liệu |
| POST | `/api/scan/analyze` | Upload ảnh, AI phân tích |
| GET | `/api/scan/history` | Lịch sử scan |
| GET | `/api/scan/:scanId` | Chi tiết scan |
| DELETE | `/api/scan/:scanId` | Xóa scan |
| POST | `/api/chat/message` | Chat AI |
| GET | `/api/chat/history` | Danh sách hội thoại |
| GET | `/api/chat/:chatId/messages` | Tin nhắn |
| GET | `/api/products` | Catalog |
| GET | `/api/products/recommended` | Gợi ý theo scan |
| GET | `/api/notifications` | Thông báo |
| POST | `/api/notifications/read-all` | Đánh dấu đã đọc |

Auth: header `Authorization: Bearer <Firebase ID token>`.

## Phân tích AI

Model: `gemini-2.0-flash`. Response JSON gồm `score`, `skinAge`, `skinType`, `metrics`, `conditions`, `recommendations`.

Nếu thiếu `GEMINI_API_KEY`, API trả fallback có cờ `usedFallback: true`.

## Rate limits

- Chung: 200 req / 15 phút / IP
- Scan analyze: 20 / giờ / IP
- Chat: 60 / 15 phút / IP

## Tests

```bash
node --test test/
```
