import { Request, Response, NextFunction } from "express";

type Role = "guest" | "orgs" | "admin";

// rbac: Guard kiểm tra vai trò người dùng trước khi vào handler.
// - Dùng như: router.post("/path", rbac(["admin"]), handler)
// - Role được gán ở middleware userContext dựa trên DB, tránh client giả mạo.
export function rbac(roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const role = req.user?.role || "guest";
    if (!roles.includes(role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next();
  };
}
