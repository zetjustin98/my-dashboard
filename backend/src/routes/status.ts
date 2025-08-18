import { Router } from "express";
import axios from "axios";

const router = Router();

// GET /api/status
// - Healthcheck MLflow với cơ chế retry tối đa 3 lần để tránh báo down do network chớp nhoáng.
// - Trả về cả `req.user` để frontend hiển thị bối cảnh người dùng hiện tại.
router.get("/", async (req, res) => {
  let mlflow_ok = false;
  try {
    const base = process.env.MLFLOW_TRACKING_URI || "http://localhost:5000";
    const url = `${base}/api/2.0/mlflow/experiments/list`;
    for (let i = 0; i < 3; i++) {
      try {
        await axios.get(url, { timeout: 2000 });
        mlflow_ok = true;
        break;
      } catch {}
      await new Promise((r) => setTimeout(r, 300));
    }
  } catch {}
  res.json({ user: req.user || null, mlflow_ok });
});

export default router;
