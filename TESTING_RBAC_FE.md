# Kịch bản test tay RBAC trên Frontend (UI)

Tài liệu này mô tả cách kiểm thử end‑to‑end RBAC trực tiếp trên giao diện web.

- Frontend: http://localhost:5173
- Backend: http://localhost:3000
- MLflow: http://localhost:5000

Các thành phần liên quan:
- Runs: `frontend/src/components/RunsTable.tsx`
- Prompts: `frontend/src/components/PromptPanel.tsx`
- Admin: `frontend/src/components/AdminPanel.tsx`
- Middleware xác thực người dùng: `backend/src/middleware/user-context.ts`

Lưu ý: Backend chỉ tin `x-username` (được set từ ô Username trên UI). Dropdown Role/Tenant trên UI chỉ là trạng thái client để điều kiện hiển thị, KHÔNG quyết định quyền thật. Người dùng mẫu (đã seed trong `backend/prisma/seed.ts`):
- `guest` → role guest
- `alice` → role orgs, tenant acme
- `bob` → role orgs, tenant beta
- `admin` → role admin

---

## 1) Chuẩn bị môi trường
1. Đảm bảo MLflow có dữ liệu (đã seed) và đang chạy cổng 5000.
2. Chạy backend dev (cổng 3000) và frontend dev (cổng 5173).
3. Mở UI: http://localhost:5173

---

## 2) Kiểm thử vai trò guest
- Thiết lập trên UI:
  - Role: guest (tùy, không ảnh hưởng backend)
  - Username: `guest`
  - Tenant: để trống
- Kỳ vọng trên UI:
  - Runs: hiển thị tất cả runs (cả `acme` và `beta`).
  - KHÔNG có cột nhập feedback.
  - Prompts: hiển thị lỗi 403 Forbidden (không có quyền).
- Thao tác:
  - Bấm "Refresh" trong bảng Runs → vẫn thấy đầy đủ.

---

## 3) Kiểm thử vai trò orgs (tenant acme)
- Thiết lập trên UI:
  - Role: orgs (tùy)
  - Username: `alice`
  - Tenant: `acme` (tùy)
- Kỳ vọng trên UI:
  - Runs: CHỈ thấy runs của `tenant=acme` (filter server‑side theo RBAC backend).
  - Có cột nhập feedback và nút Send.
  - Có nút "View feedbacks" để xem danh sách feedback của từng run.
  - Prompts: hiển thị prompt hiện tại của tenant `acme`.
- Thao tác:
  - Chọn một run `acme` → nhập “Good run” → Send → hiện thông báo "Feedback submitted".
  - Bấm "View feedbacks" dưới run vừa gửi → thấy danh sách feedback (gồm username và thời gian).
  - (Nếu PromptPanel hỗ trợ customize) Nhập “New prompt for acme” → Submit → tạo prompt custom (201).

---

## 4) Kiểm thử vai trò orgs (tenant beta)
- Thiết lập trên UI:
  - Role: orgs (tùy)
  - Username: `bob`
  - Tenant: `beta` (tùy)
- Kỳ vọng trên UI:
  - Runs: CHỈ thấy `tenant=beta`.
  - Có thể gửi feedback cho run `beta`.
  - Có nút "View feedbacks" để xem danh sách feedback theo run.
  - Prompts: hiển thị prompt của `beta`.
- Thao tác:
  - Gửi feedback vào một run `beta` → thông báo thành công.
  - Bấm "View feedbacks" để xem nội dung feedback của run đó.
  - (Nếu có) Customize prompt cho `beta` → 201.

---

## 5) Kiểm thử vai trò admin
- Thiết lập trên UI:
  - Role: admin (tùy)
  - Username: `admin`
  - Tenant: để trống
- Kỳ vọng trên UI:
  - Runs: thấy tất cả tenants (acme + beta).
  - Prompts: hiển thị overview (không 403). LƯU Ý: hiện chưa có trường "title" cho prompt, admin xem `content` và version.
  - Admin panel: xuất hiện.
- Thao tác:
  - Trong Admin panel:
    - Bấm "Refresh" để xem "Feedback counts" theo run (thấy các feedback vừa tạo).
    - Bấm "Refresh" tại mục "Recent feedbacks" để xem danh sách feedback mới nhất (nội dung, `run_id`, `username`, thời gian).
    - Nhập “Master vNext …” để tạo prompt master version mới → Submit → 201 (áp dụng với tenants chưa custom prompt riêng).
  - Trên RunsTable: bấm "View feedbacks" tại bất kỳ run nào để xem nội dung feedback của run đó.

---

## 6) Các tình huống thường gặp
- Đã chọn Role/Tenant trên UI nhưng vẫn thấy 403 ở Prompts, hoặc Runs không filter đúng:
  - Kiểm tra ô Username. Backend xác thực quyền theo Username → DB. Đặt Username đúng (guest/alice/bob/admin).
- Orgs không thể gửi hoặc xem feedback cross‑tenant (ví dụ `alice` cho run của `beta`) → backend kiểm tra tag `tenant` của run và trả 403.
- Nếu đổi Username mà UI chưa cập nhật danh sách, bấm "Refresh" trong phần Runs/Prompts.

---

## 7) API tham chiếu nhanh (phục vụ debug FE)
- Runs: `GET /api/runs`
- Feedback:
  - Gửi: `POST /api/feedback` body: `{ run_id, message }` (orgs/admin)
  - Đếm theo run: `GET /api/feedback/counts` (admin)
  - Xem theo run: `GET /api/feedback/by-run/:run_id` (orgs/admin; orgs bị giới hạn tenant)
  - Recent: `GET /api/feedback/recent?limit=20` (admin)
- Prompts:
  - Orgs/Admin: `GET /api/prompts` (orgs: trả prompt tenant; admin: overview)
  - Orgs customize: `POST /api/prompts/customize` body: `{ content }`
  - Admin tạo master: `POST /api/admin/prompts/new-version` body: `{ content }`

---

## 8) Tham chiếu code quan trọng
- RBAC middleware: `backend/src/middleware/rbac.ts`
- User context: `backend/src/middleware/user-context.ts`
- Runs API: `backend/src/routes/runs.ts`, `backend/src/services/mlflow.ts`
- Prompts API: `backend/src/routes/prompts.ts`, `backend/src/services/prompts.ts`
- Feedback API: `backend/src/routes/feedback.ts`, `backend/src/repositories/feedback-repository.ts`
- Admin API: `backend/src/routes/admin.ts`
