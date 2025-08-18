# AI Runs Dashboard (Express + TS, React + Vite, MLflow, SQLite)

## Kiến trúc
- **backend/**: ExpressJS (TypeScript), REST API, Prisma + SQLite, kết nối MLflow.
- **frontend/**: React (Vite + TS), UI tối giản kiểm thử backend.
- **docker-compose**: 4 service `backend`, `frontend`, `mlflow`, `mlflow-seeder` (seeder tùy chọn).

## Chạy nhanh bằng Docker Compose
Yêu cầu: Docker >= 20, Docker Compose >= v2

```bash
docker compose up -d --build
```
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000
- MLflow UI: http://localhost:5000

Backend tự động migrate + seed:
- Users: `admin (admin)`, `alice (orgs, acme)`, `bob (orgs, beta)`, `guest (guest)`
- Master prompt v1.

### Environment trước khi chạy Docker
- Không bắt buộc tạo `backend/.env` (Compose đã set `DATABASE_URL` và `MLFLOW_TRACKING_URI`).
- Nếu muốn override thêm biến (ví dụ CORS): tạo `backend/.env` và Compose sẽ load chúng khi build runtime.

Ví dụ `backend/.env` (tùy chọn khi dùng Docker):
```env
PORT=3000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
# Compose đã set sẵn 2 biến sau, KHÔNG cần đặt lại trừ khi bạn hiểu rõ:
# DATABASE_URL=file:/app/data/app.db
# MLFLOW_TRACKING_URI=http://mlflow:5000
```

## Cấu hình & Môi trường
- Backend env (xem `backend/.env.example`):
  - `PORT=3000`
  - `NODE_ENV=development`
  - `DATABASE_URL=file:/app/data/app.db` (được set qua docker compose)
  - `MLFLOW_TRACKING_URI=http://mlflow:5000` (khi chạy qua docker compose)
  - `CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173` (có thể nhiều origin, phân tách bằng dấu phẩy)
- Frontend env:
  - `VITE_API_BASE=http://localhost:3000`

## RBAC & Isolation
- guest: chỉ xem runs.
- orgs: xem runs theo tenant, xem prompt của tenant (custom ưu tiên, fallback master), gửi feedback, customize prompt.
- admin: xem tất cả, xem tổng hợp prompt, xem feedback counts, tạo master prompt version mới (không override tenant đã custom).

Backend enforce bằng middleware `userContext` và `rbac()` theo route.
- `userContext`: chỉ đọc `x-username` từ request; tra DB (`users`) để suy ra `role` và `tenant`.
- Không tin cậy `x-role`/`x-tenant` từ client. Đây là cơ chế demo; production nên dùng JWT/OIDC.

## Hướng dẫn sử dụng UI
- Ở góc trên, chọn **Role**, **Username**, và (nếu cần) **Tenant**.
- Bảng **Runs**: xem `run_id`, `status`, top metrics/params; gửi feedback (ẩn với guest).
- **Prompts**: orgs xem prompt hiệu lực + customize; admin xem master và tổng quan tenants.
- **Admin**: xem feedback counts, tạo master prompt version mới.

Tham khảo kịch bản kiểm thử RBAC trên UI: xem file `TESTING_RBAC_FE.md`.

## Architectural Decisions
- **Tách lớp**: `backend/` (Express + Prisma + SQLite) tách rời `frontend/` (Vite + React). `mlflow/` độc lập (Docker) nhằm dễ thay thế/scale.
- **Multi-tenant đơn giản**: Phân tách dữ liệu bằng cột `tenant` trong các bảng liên quan (ví dụ `prompts`, `feedback`). Các truy vấn luôn kèm filter theo `tenant` nếu là role orgs.
- **Prompt override**: Lưu lịch sử theo `version`, với master và các bản tùy biến theo tenant, đáp ứng cả hiển thị và nâng cấp không phá vỡ custom.
- **Service MLflow**: Giao tiếp qua REST; health/status `/api/status` dùng chính service `fetchRuns()` để phản ánh khả năng truy vấn thật.

## API chính
- `GET /api/status` → `{ user, mlflow_ok }`
- `GET /api/runs` (guest/orgs/admin)
- `GET /api/prompts` (orgs/admin)
- `POST /api/prompts/customize` (orgs) body: `{ content }`
- `POST /api/feedback` (orgs/admin) body: `{ run_id, message }`
- `GET /api/feedback/counts` (admin)
- `POST /api/admin/prompts/new-version` (admin) body: `{ content }`


## Dev cục bộ (không dùng Docker)
Chạy cả FE + BE từ thư mục gốc bằng npm (không Docker cho FE/BE):

1) Tạo file môi trường cho backend (BẮT BUỘC khi chạy npm):
```env
# backend/.env
PORT=3000
NODE_ENV=development

# Prisma datasource (SQLite)
DATABASE_URL="file:./dev.db"

# MLflow tracking server
# Dev mặc định là localhost; nếu chạy trong Docker compose có thể là http://mlflow:5000
MLFLOW_TRACKING_URI=http://localhost:5000

# CORS origins (comma-separated)
# Ví dụ nhiều origin: http://localhost:5173,http://127.0.0.1:5173
CORS_ORIGIN=http://localhost:5173

```

2) Khởi động MLflow (khuyến nghị dùng Docker cho riêng MLflow):
```bash
docker compose up -d mlflow
```

2b) Chạy seeder mẫu cho MLflow (tùy chọn, chạy một lần):
```bash
# đảm bảo service mlflow đã healthy trước khi seed
docker compose run --rm mlflow-seeder

# Hoặc để xem log trực tiếp (seeder sẽ chạy xong rồi thoát):
docker compose up --no-deps mlflow-seeder
```

3) Cài phụ thuộc và chạy dev:
```bash
# ở thư mục gốc
npm ci                # cài deps root (chứa concurrently)
npm run install:all   # cài deps backend + frontend
npm run dev           # chạy đồng thời FE và BE
```
- FE: http://localhost:5173
- BE: http://localhost:3000

4) Kiểm tra nhanh:
```bash
curl -sS http://localhost:3000/api/status
curl -sS http://localhost:3000/api/runs | jq .
```

## Chạy test

### Cách 1: Dùng Docker cho MLflow + chạy test bằng npm (khuyến nghị)
- Yêu cầu: tạo `backend/.env` như mục Dev cục bộ (ít nhất có `DATABASE_URL` và `MLFLOW_TRACKING_URI`).
- Khởi động MLflow:
  ```bash
  docker compose up -d mlflow
  ```
- Chạy test (một lần):
  ```bash
  cd backend
  npm ci
  npm test
  ```
- Chạy test watch:
  ```bash
  npm run test:watch
  ```
- Coverage:
  ```bash
  npm run test:coverage
  ```

Lưu ý: Bộ test có case kiểm tra kết nối MLflow (`mlflow_ok`), vì vậy cần MLflow đang chạy ở `http://localhost:5000`.

### Cách 2: Dev local hoàn toàn bằng npm
- Vẫn cần `backend/.env` y như trên.
- Bạn có thể chạy MLflow cục bộ nếu đã cài, hoặc vẫn dùng Docker chỉ cho MLflow.
- Các lệnh test giống hệt Cách 1 (chạy bên trong thư mục `backend/`).

Kiểm thử RBAC end‑to‑end trên Frontend (UI): xem chi tiết trong `TESTING_RBAC_FE.md`.

## Khởi tạo DB & seed (SQLite)
- Tự động: khi chạy `npm run dev`, backend sẽ tự `prisma generate` → `prisma migrate deploy` → `prisma db seed` trước khi start, giúp tái tạo DB nếu bạn đã xóa file DB.
- Thủ công (nếu muốn chạy riêng):
  ```bash
  # Tại thư mục backend/
  npm ci
  npx prisma generate
  npx prisma migrate deploy
  npx prisma db seed

  # Sau đó chạy dev backend
  npm run dev
  ```
  Seed mặc định tạo các user `guest`, `alice (orgs, acme)`, `bob (orgs, beta)`, `admin` và `master prompt v1`.

- Hoặc chạy riêng lẻ:
  - Backend:
    ```bash
    cd backend && npm ci && npm run dev  # PORT=3000
    ```
  - Frontend:
    ```bash
    cd frontend && npm ci && npm run dev  # http://localhost:5173
    ```

## Ghi chú bảo mật
- Auth đơn giản chỉ để demo RBAC; không dùng cho production.
- Chỉ chấp nhận `x-username`; `role` và `tenant` được ánh xạ từ DB server-side.
- Hãy kiểm soát nguồn headers/params trong triển khai thực tế.

## Secure API & Data Isolation
- **Data isolation**: Tất cả endpoints có liên quan đến dữ liệu tenant đều kiểm soát quyền truy cập qua `rbac()` và filter theo `tenant` từ `req.user`.
- **Least privilege**: guest chỉ đọc public; orgs chỉ xem/ghi trong phạm vi tenant; admin có full-access nhưng routes quản trị riêng.
- **Input validation**: README đã nêu phần cải thiện sẽ áp dụng `zod` để ràng buộc payload, giúp giảm rủi ro injection/invalid input.
- **Hardening đề xuất**: rate-limit theo IP/API key, audit log các hành động ghi, JWT/OIDC cho xác thực chuẩn.

## Deployment
- **Frontend (Vite)**:
  - Build: `cd frontend && npm ci && npm run build` → tạo `frontend/dist/`.
  - Có thể deploy lên Netlify/Vercel (chọn framework Vite). `VITE_API_BASE` đặt về URL backend public.
- **Backend (Express)**:
  - Chạy native: `cd backend && npm ci && npm run build && npm start` (cần `DATABASE_URL`, `MLFLOW_TRACKING_URI`).
  - Hoặc dùng Docker: `backend/Dockerfile` + compose.
- **MLflow**: giữ riêng trong Docker để dễ vận hành (`docker compose up -d mlflow`).

## Troubleshooting
- **Reset sạch compose và chạy lại từ đầu**:
  ```bash
  docker compose down -v --remove-orphans
  docker compose up -d --build
  ```
- **Cổng 3000 đang bận (EADDRINUSE)**:
  - Dừng tiến trình cũ rồi chạy lại:
    ```bash
    lsof -i :3000
    kill -9 <PID>
    ```
- **MLflow khởi động chậm**:
  - Đã tối ưu: `GUNICORN_CMD_ARGS=--workers 1 --timeout 60`, healthcheck đơn giản `GET /`.
  - Backend dùng `depends_on: service_started` để không chờ MLflow healthy hoàn toàn.
  - Kiểm tra nhanh:
    ```bash
    docker compose logs --tail=100 mlflow
    curl -s http://localhost:3000/api/status
    ```
  - Tạo sample runs như hướng dẫn để UI/Endpoints có dữ liệu.

## Lưu ý & Điểm cần cải thiện (bài test ứng tuyển)
Vì đây là bài test để ứng tuyển nên tạm thời bỏ qua các mục dưới; tuy nhiên khi làm thực tế cần bổ sung:

- **Validation mạnh bằng zod**
  - Dù đã có `zod` trong dependencies nhưng chưa áp dụng.
  - Áp dụng schema chặt chẽ (length, pattern, required) cho payload các endpoint, ví dụ `POST /api/feedback`, `POST /api/prompts/customize`.
- **Input layer validation**
  - Đặt validation tại lớp nhận input (middleware/controller) để chặn sớm dữ liệu không hợp lệ.
- **Rate-limit, audit log, và auth thực (JWT/OIDC)**
  - Hiện chỉ có cơ chế demo (RBAC theo `x-username`). Production nên dùng JWT/OIDC, thêm rate-limit để chống abuse, và audit log cho các hành động nhạy cảm.
- **Error handling đồng nhất**
  - Thêm wrapper/bộ lọc lỗi cho routes để trả về cấu trúc lỗi nhất quán (mã lỗi, thông điệp, chi tiết), log đầy đủ, không lộ stack trace ở production.

## License
MIT
