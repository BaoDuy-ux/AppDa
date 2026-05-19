# Cấu hình Firebase — project **dermascan-8853e**

> App + backend phải dùng **cùng một** Firebase project. Không trộn `dermascan-e686b` (cũ).

## Checklist đồng bộ

| # | Việc | File / nơi |
|---|------|------------|
| 1 | Tải `google-services.json` từ Console project **dermascan-8853e** | Thay `DermaScan/app/google-services.json` |
| 2 | Cập nhật Web Client ID trong `strings.xml` | Lấy từ `oauth_client` có `client_type: 3` trong JSON mới |
| 3 | Tải Service Account (project **8853e**) | `backend-node/firebase-service-account.json` |
| 4 | Storage bucket trong `.env` | `dermascan-8853e.firebasestorage.app` (đã cập nhật) |
| 5 | Bật Auth, Firestore, Storage | Firebase Console project **8853e** |
| 6 | Sync Gradle + chạy lại backend | `npm run dev` |

---

## 1. Android — `google-services.json`

1. [Firebase Console](https://console.firebase.google.com/) → **dermascan-8853e**
2. Project settings → Your apps → Android `com.example.dermascan`
3. Tải **google-services.json**
4. Copy đè:

```
DermaScan/app/google-services.json
```

5. Mở JSON, tìm `client_id` có `"client_type": 3` → copy vào `strings.xml`:

```xml
<string name="google_web_client_id">PASTE_CLIENT_ID_HERE</string>
```

6. Android Studio → **Sync Project with Gradle Files**

Hoặc chạy:

```powershell
cd g:\Documents\DermaScan\scripts
.\install-google-services.ps1 -SourcePath "C:\Users\TEC\Downloads\google-services.json"
```

(rồi cập nhật `strings.xml` thủ công)

---

## 2. Backend

```env
FIREBASE_STORAGE_BUCKET=dermascan-8853e.firebasestorage.app
FIREBASE_SERVICE_ACCOUNT=firebase-service-account.json
```

Service account: Console **dermascan-8853e** → Project settings → Service accounts → **Generate new private key** → lưu `backend-node/firebase-service-account.json`.

```powershell
cd g:\Documents\DermaScan\backend-node
npm run dev
```

Kiểm tra: http://localhost:8000/health/basic

---

## 3. Authentication & Firestore

Trên project **dermascan-8853e** (không phải project cũ):

- **Authentication** → Email/Password: Enabled
- **Firestore** → Create database
- **Storage** → Get started

Firestore rules (dev):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## 4. Dữ liệu cũ (e686b)

User/scan đăng ký trên project **e686b** **không** hiện trên **8853e**. Cần đăng ký lại trên app sau khi đổi JSON.

---

## Truy vấn / xóa dữ liệu

Console → **dermascan-8853e** → Firestore → `users` → `{uid}` → `scans` / `chats` / `notifications`.
