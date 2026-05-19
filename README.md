# DermaScan

Ứng dụng phân tích da bằng AI gồm **Android (Jetpack Compose)** và **backend Node.js/Express**.

## Cấu trúc

| Thư mục | Mô tả |
|---------|--------|
| `DermaScan/` | Ứng dụng Android |
| `backend-node/` | API REST, Gemini, Firebase Admin |

## Yêu cầu

- Node.js 20+
- Android Studio (API 35, JDK 11)
- Firebase project (Auth, Firestore, Storage)
- Google Gemini API key

## Chạy backend

```bash
cd backend-node
cp .env.example .env
# Điền GEMINI_API_KEY, FIREBASE_STORAGE_BUCKET
# Đặt firebase-service-account.json trong backend-node/
npm install
npm run dev
```

API mặc định: `http://0.0.0.0:8000`

## Chạy Android

1. Mở thư mục `DermaScan/` trong Android Studio.
2. Đảm bảo `app/google-services.json` khớp Firebase project.
3. **Emulator**: `BuildConfig.API_BASE_URL` = `http://10.0.2.2:8000/` (mặc định debug).
4. **Thiết bị thật**: sửa `API_BASE_URL` trong `app/build.gradle.kts` (debug) thành IP máy host, ví dụ `http://192.168.1.10:8000/`, và thêm IP vào `network_security_config.xml`.
5. Build & Run.

## API chính

- `GET /health/basic` — trạng thái hệ thống
- `GET/POST /api/auth/me`, `/profile`, `/favorites`, `DELETE /account`
- `POST /api/scan/analyze`, `GET /history`, `GET /:id`, `DELETE /:id`
- `POST /api/chat/message`, `GET /history`, `GET /:chatId/messages`
- `GET /api/products`, `GET /recommended`
- `GET /api/notifications`, `POST /read-all`

## Tính năng đã hoàn thiện

- Phân tích da Gemini (score, skin age, skin type, radar metrics, conditions)
- Thông báo in-app (Firestore) khi quét xong, gợi ý sản phẩm, chat
- Yêu thích sản phẩm đồng bộ server
- Xóa scan / xóa tài khoản
- Lộ trình cá nhân từ kết quả quét
- Chia sẻ báo cáo, tìm mua sản phẩm, hỗ trợ email, tìm bác sĩ
- Rate limiting cơ bản trên API

## Lưu ý y khoa

Ứng dụng chỉ mang tính **giáo dục**, không thay thế chẩn đoán của bác sĩ da liễu.

## Production

- Đổi `API_BASE_URL` bản release sang HTTPS
- Tắt cleartext traffic trên Android
- Không commit `.env` hay service account JSON
