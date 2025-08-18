import { PromptRepository } from "repositories/prompt-repository";

// Prompts service: quản lý logic prompt theo multi-tenant
// - getCurrentPromptForTenant: nếu tenant có custom -> lấy version cao nhất; nếu không -> lấy master mới nhất
// - customizePrompt: tenant tạo bản ghi mới với version kế tiếp (không chạm master)
// - createNewMasterVersion: tạo master v+1 và "fanout" version=1 cho những tenant CHƯA từng custom
export async function getCurrentPromptForTenant(tenant: string) {
  const custom = await PromptRepository.getLatestByTenant(tenant);
  if (custom) return custom;
  const master = await PromptRepository.getMasterLatest();
  return master || null;
}

export async function getAdminPromptOverview() {
  const master = await PromptRepository.getMasterLatest();
  const tenants = await PromptRepository.listDistinctTenantsFromUsers();
  const rows = await Promise.all(
    tenants.map(async (t) => ({ tenant: t, current: await getCurrentPromptForTenant(t) }))
  );
  return { master, tenants: rows };
}

export async function customizePrompt(tenant: string, content: string) {
  const next = await PromptRepository.getNextVersionForTenant(tenant);
  await PromptRepository.insert(tenant, next, content);
  return { tenant, version: next, content };
}

export async function createNewMasterVersion(content: string) {
  const nextMaster = await PromptRepository.getNextVersionForTenant("master");
  await PromptRepository.insert("master", nextMaster, content);

  // fanout to tenants that have no custom yet
  const tenants = await PromptRepository.listDistinctTenantsFromUsers();
  await Promise.all(
    tenants.map(async (t) => {
      const existing = await PromptRepository.getLatestByTenant(t);
      if (!existing) {
        await PromptRepository.insert(t, 1, content);
      }
    })
  );
  return { master_version: nextMaster };
}
