import { Request, Response, NextFunction } from "express";
import { UserRepository } from "repositories/user-repository";

// userContext: Xác định danh tính người dùng cho mỗi request.
// - Chỉ nhận 'x-username' từ client (demo). Không cho client tự gửi role/tenant.
// - Vai trò (role) và tenant được ánh xạ server-side từ bảng `users` để tránh giả mạo.
// - Nếu không tìm thấy user trong DB -> mặc định guest, tenant=null.
export function userContext(req: Request, _res: Response, next: NextFunction) {
  (async () => {
    const username = (req.header("x-username") || (req.query.username as string) || "guest") as string;
    const row = await UserRepository.findByUsername(username);
    const role = (row?.role as any) || "guest";
    const tenant = row?.tenant || null;
    req.user = { role, tenant, username };
  })()
    .then(() => next())
    .catch(next);
}
