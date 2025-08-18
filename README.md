# AI Runs Dashboard (Express + TS, React + Vite, MLflow, SQLite)

## Kiến trúc
- **backend/**: ExpressJS (TypeScript), REST API, Prisma + SQLite, kết nối MLflow.
- **frontend/**: React (Vite + TS), UI tối giản kiểm thử backend.
- **docker-compose**: 3 service `backend`, `frontend`, `mlflow`.

## Chạy nhanh bằng Docker Compose
Yêu cầu: Docker >= 20, Docker Compose >= v2

```bash
docker-compose up --build
```
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000
- MLflow UI: http://localhost:5000

Backend tự động migrate + seed:
- Users: `admin (admin)`, `alice (orgs, org_1)`, `bob (orgs, org_2)`
- Master prompt v1.

## Cấu hình & Môi trường
- Backend env (xem `backend/.env.example`):
  - `PORT=3000`
  - `NODE_ENV=development`
  - `DATABASE_URL="file:../data/app.db"`
  - `MLFLOW_TRACKING_URI=http://localhost:5000` (hoặc `http://mlflow:5000` khi chạy qua docker compose)
  - `CORS_ORIGIN=http://localhost:5173` (có thể nhiều origin, phân tách bằng dấu phẩy)
- Frontend env:
  - `VITE_API_BASE=http://localhost:3000`

## RBAC & Isolation
- guest: chỉ xem runs.
- orgs: xem runs theo tenant, xem prompt của tenant (custom ưu tiên, fallback master), gửi feedback, customize prompt.
- admin: xem tất cả, xem tổng hợp prompt, xem feedback counts, tạo master prompt version mới (không override tenant đã custom).

Backend enforce bằng middleware `userContext` và `rbac()` theo route.
- `userContext`: chỉ đọc `x-username` từ request; tra DB (`users`) để suy ra `role` và `tenant`.
- Không tin cậy `x-role`/`x-tenant` từ client. Đây là cơ chế demo; production nên dùng JWT/OIDC.

## API chính
- `GET /api/status` → `{ user, mlflow_ok }`
- `GET /api/runs` (guest/orgs/admin)
- `GET /api/prompts` (orgs/admin)
- `POST /api/prompts/customize` (orgs) body: `{ content }`
- `POST /api/feedback` (orgs/admin) body: `{ run_id, message }`
- `GET /api/feedback/counts` (admin)
- `POST /api/admin/prompts/new-version` (admin) body: `{ content }`

### Gợi ý test nhanh bằng curl
- Guest:
  ```bash
  curl -s http://localhost:3000/api/runs
  ```
- Orgs (alice, org_1):
  ```bash
  curl -s -H 'x-username: alice' http://localhost:3000/api/runs
  curl -s -X POST -H 'Content-Type: application/json' -H 'x-username: alice' \
    -d '{"run_id":"<run_of_org_1>","message":"good"}' \
    http://localhost:3000/api/feedback
  ```
- Admin:
  ```bash
  curl -s -H 'x-username: admin' http://localhost:3000/api/feedback/counts
  ```

## Prompt Inheritance & Override
- Hiển thị: nếu tenant có custom → dùng version cao nhất; nếu không → dùng master version mới nhất.
- Orgs customize: thêm bản ghi mới `prompts(tenant=<t>, version=next, content)`.
- Admin new version: tạo `master v+1` và **chỉ** tạo bản ghi cho các tenant chưa từng custom (version=1); không chạm tenants đã custom.

## Tạo dữ liệu MLflow mẫu
Sau khi `docker-compose up`, mở shell tạm thởi trong container `mlflow` hoặc dùng Python cục bộ trỏ tới `http://localhost:5000`.

Ví dụ Python (chạy bên ngoài, cần `pip install mlflow`):
```python
import mlflow
mlflow.set_tracking_uri("http://localhost:5000")
mlflow.set_experiment("demo")
with mlflow.start_run(tags={"tenant": "org_1"}) as run:
    mlflow.log_metric("accuracy", 0.91)
    mlflow.log_param("model", "xgboost")
    print("run_id:", run.info.run_id)
```
Tạo vài runs với `tenant = org_1` và `org_2`. Frontend sẽ hiển thị theo role/tenant bạn chọn.

## Hướng dẫn sử dụng UI
- Ở góc trên, chọn **Role**, **Username**, và (nếu cần) **Tenant**.
- Bảng **Runs**: xem `run_id`, `status`, top metrics/params; gửi feedback (ẩn với guest).
- **Prompts**: orgs xem prompt hiệu lực + customize; admin xem master và tổng quan tenants.
- **Admin**: xem feedback counts, tạo master prompt version mới.

## Dev cục bộ (không dùng Docker)
- Chạy cả FE + BE từ thư mục gốc:
  ```bash
  # Cài phụ thuộc ở backend + frontend và root
  npm run install:all
  npm install

  # Chạy đồng thởi FE và BE
  npm run dev
  ```
  - FE: http://localhost:5173
  - BE: http://localhost:3000
  - Yêu cầu MLflow đang chạy ở `http://localhost:5000` (xem compose) hoặc cấu hình `MLFLOW_TRACKING_URI` tương ứng.

### Khởi tạo DB & seed (SQLite)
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

## Troubleshooting
- Cổng 3000 đang bận (EADDRINUSE):
  - Dừng tiến trình cũ rồi chạy lại dev. Ví dụ trên Linux/macOS:
    ```bash
    killport 3000  # nếu có tiện ích killport
    # hoặc
    lsof -i :3000
    kill -9 <PID>
    ```
  - Sau đó `npm run dev` lại.
- MLflow unhealthy trong `docker ps`:
  - Compose có `healthcheck` trên MLflow; lần đầu MLflow cài đặt gói và khởi chạy có thể mất thời gian.
  - Backend có `depends_on: service_healthy` nên sẽ chờ MLflow sẵn sàng.
  - Kiểm tra lại trạng thái:
    ```bash
    docker compose logs --tail=100 mlflow
    curl -s http://localhost:3000/api/status
    ```
  - Tạo sample runs như hướng dẫn để UI/Endpoints có dữ liệu.

## License
MIT