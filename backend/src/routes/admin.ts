import { Router } from "express";
import { rbac } from "middleware/rbac";
import { createNewMasterVersion } from "services/prompts";

const router = Router();

router.post("/prompts/new-version", rbac(["admin"]), async (req, res) => {
  const content = (req.body?.content as string) || "";
  if (!content.trim()) return res.status(400).json({ error: "content required" });
  const result = await createNewMasterVersion(content);
  res.status(201).json(result);
});

export default router;
