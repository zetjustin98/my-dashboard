import { Router } from "express";
import { rbac } from "middleware/rbac";
import { getAdminPromptOverview, getCurrentPromptForTenant, customizePrompt } from "services/prompts";

const router = Router();

router.get("/", rbac(["orgs", "admin"]), async (req, res) => {
  const role = req.user!.role;
  if (role === "orgs") {
    const tenant = req.user!.tenant!;
    const prompt = await getCurrentPromptForTenant(tenant);
    return res.json({ tenant, prompt });
  }
  // admin overview
  return res.json(await getAdminPromptOverview());
});

router.post("/customize", rbac(["orgs"]), async (req, res) => {
  const tenant = req.user!.tenant!;
  const content = (req.body?.content as string) || "";
  if (!content.trim()) return res.status(400).json({ error: "content required" });
  const result = await customizePrompt(tenant, content);
  return res.status(201).json(result);
});

export default router;
