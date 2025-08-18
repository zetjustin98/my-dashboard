import { Router } from "express";
import { rbac } from "middleware/rbac";
import { getRunTenant } from "services/mlflow";
import { UserRepository } from "repositories/user-repository";
import { FeedbackRepository } from "repositories/feedback-repository";

const router = Router();

// POST /api/feedback
// - Cho phép orgs/admin gửi feedback cho một run
// - Với orgs: xác thực run thuộc đúng tenant bằng cách đọc tag 'tenant' từ MLflow (getRunTenant)
// - Mục tiêu: ngăn chặn cross-tenant data leakage
router.post("/", rbac(["orgs", "admin"]), async (req, res) => {
  const { run_id, message } = req.body || {};
  if (!run_id || !message) return res.status(400).json({ error: "run_id and message required" });

  const user = await UserRepository.findByUsername(req.user!.username);
  if (!user) return res.status(400).json({ error: "Unknown user" });

  // Nếu là orgs: xác thực run thuộc đúng tenant theo tag 'tenant' trên MLflow
  if (user.role === "orgs") {
    try {
      const runTenant = await getRunTenant(run_id);
      if (!runTenant || runTenant !== user.tenant) {
        return res.status(403).json({ error: "Run does not belong to your tenant" });
      }
    } catch (e: any) {
      return res.status(502).json({ error: e.message || "Failed to validate run tenant" });
    }
  }

  const created = await FeedbackRepository.create({
    run_id,
    user_id: user.id,
    tenant: user.tenant ?? (req.user!.tenant as string) ?? "",
    message,
  });
  res.status(201).json({ id: created.id });
});

router.get("/counts", rbac(["admin"]), async (_req, res) => {
  const rows = await FeedbackRepository.countsByRun();
  res.json(rows);
});

// GET /api/feedback/by-run/:run_id
// - orgs: chỉ xem được feedbacks của run thuộc tenant của mình
// - admin: xem được mọi run
router.get("/by-run/:run_id", rbac(["orgs", "admin"]), async (req, res) => {
  const { run_id } = req.params as { run_id: string };
  if (!run_id) return res.status(400).json({ error: "run_id required" });

  const user = await UserRepository.findByUsername(req.user!.username);
  if (!user) return res.status(400).json({ error: "Unknown user" });

  if (user.role === "orgs") {
    try {
      const runTenant = await getRunTenant(run_id);
      if (!runTenant || runTenant !== user.tenant) {
        return res.status(403).json({ error: "Run does not belong to your tenant" });
      }
    } catch (e: any) {
      return res.status(502).json({ error: e.message || "Failed to validate run tenant" });
    }
  }

  const rows = await FeedbackRepository.listByRun(run_id);
  res.json(rows);
});

// GET /api/feedback/recent?limit=20
// - admin only: xem feedbacks gần đây nhất trên toàn hệ thống
router.get("/recent", rbac(["admin"]), async (req, res) => {
  const limit = Math.max(1, Math.min(100, parseInt(String(req.query.limit ?? "20"), 10) || 20));
  const rows = await FeedbackRepository.recent(limit);
  res.json(rows);
});

export default router;

