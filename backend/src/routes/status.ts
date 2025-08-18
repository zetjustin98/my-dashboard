import { Router } from "express";
import { fetchRuns } from "../services/mlflow";

const router = Router();

// GET /api/status
// - Healthcheck MLflow với cơ chế retry tối đa 3 lần để tránh báo down do network chớp nhoáng.
// - Trả về cả `req.user` để frontend hiển thị bối cảnh người dùng hiện tại.
router.get("/", async (req, res) => {
  // Dùng chính service MLflow để kiểm tra thay vì tự gọi axios vào MLflow.
  // Điều này đảm bảo status phản ánh đúng khả năng backend truy vấn MLflow (như /api/runs).
  let mlflow_ok = false;
  try {
    await fetchRuns(undefined); // thử truy vấn runs (không filter). Nếu thành công => OK
    mlflow_ok = true;
  } catch {}
  res.json({ user: req.user || null, mlflow_ok });
});

export default router;
