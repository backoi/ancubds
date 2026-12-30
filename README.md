# An Cư — sàn giao dịch bất động sản — mã nguồn web

Next.js 16 + Prisma. Cơ sở dữ liệu chạy thử: SQLite. Cần Node.js 20.9 trở lên.

## Chạy trên máy

```bash
cd web
cp .env.example .env        # điền SESSION_SECRET, SMTP… khi cần
npm ci
npx prisma generate
npx prisma migrate deploy
npm run seed                # tạo dữ liệu mẫu, in ra tài khoản thử
npm run dev                 # mở http://localhost:3000
```

## Biến môi trường

Danh sách biến ở `web/.env.example`. Khi chạy thật bắt buộc có `SESSION_SECRET` (tối thiểu 32 ký tự, sinh bằng `openssl rand -hex 32`); gửi mã đăng nhập qua email cần các biến `SMTP_*`.

## Build bản chạy thật

```bash
npm run build
npm start
```

Phạm vi bàn giao: xem `BAN-GIAO.md`.
