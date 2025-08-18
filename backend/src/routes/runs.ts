import { Router } from "express";
import { fetchRuns } from "../services/mlflow";

const router = Router();

// GET /api/runs
// - guest/admin: lấy toàn bộ (demo). Trong thực tế có thể giới hạn thêm.
// - orgs: chỉ xem run thuộc tenant của mình (filter qua tag 'tenant' ở MLflow).
router.get("/", async (req, res) => {
  const role = req.user?.role || "guest";
  const tenant = req.user?.tenant || null;

  try {
    const runs = await fetchRuns(role === "orgs" ? tenant : undefined);
    res.json(runs);
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Failed to fetch runs" });
  }
});

export default router;
