import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("repositories/prompt-repository", () => ({
  PromptRepository: {
    getLatestByTenant: vi.fn(),
    getMasterLatest: vi.fn(),
    getNextVersionForTenant: vi.fn(),
    insert: vi.fn(),
    listDistinctTenantsFromUsers: vi.fn(),
  },
}));

import { getCurrentPromptForTenant, customizePrompt, createNewMasterVersion } from "../src/services/prompts";
import { PromptRepository } from "repositories/prompt-repository";

describe("services/prompts", () => {
  beforeEach(() => vi.clearAllMocks());

  it("getCurrentPromptForTenant trả custom nếu có, ngược lại lấy master", async () => {
    PromptRepository.getLatestByTenant.mockResolvedValueOnce({ tenant: "t1", version: 2, content: "c" });
    const a = await getCurrentPromptForTenant("t1");
    expect(a).toMatchObject({ tenant: "t1", version: 2 });

    // Không có custom -> dùng master
    PromptRepository.getLatestByTenant.mockResolvedValueOnce(null);
    PromptRepository.getMasterLatest.mockResolvedValueOnce({ tenant: "master", version: 3, content: "m" });
    const b = await getCurrentPromptForTenant("t2");
    expect(b).toMatchObject({ tenant: "master", version: 3 });
  });

  it("customizePrompt tăng version theo tenant và insert bản ghi mới", async () => {
    PromptRepository.getNextVersionForTenant.mockResolvedValueOnce(5);
    const r = await customizePrompt("t1", "hello");
    expect(PromptRepository.insert).toHaveBeenCalledWith("t1", 5, "hello");
    expect(r).toMatchObject({ tenant: "t1", version: 5, content: "hello" });
  });

  it("createNewMasterVersion tạo master v+1 và fanout cho tenants chưa custom, không override tenants đã custom", async () => {
    PromptRepository.getNextVersionForTenant.mockResolvedValueOnce(4); // next master
    PromptRepository.listDistinctTenantsFromUsers.mockResolvedValueOnce(["t1", "t2"]);
    // t1 đã custom, t2 chưa
    PromptRepository.getLatestByTenant
      .mockResolvedValueOnce({ tenant: "t1", version: 2, content: "x" })
      .mockResolvedValueOnce(null);

    const res = await createNewMasterVersion("master-v4");

    expect(PromptRepository.insert).toHaveBeenCalledWith("master", 4, "master-v4");
    // t1 không bị override
    expect(PromptRepository.insert).not.toHaveBeenCalledWith("t1", expect.any(Number), expect.any(String));
    // t2 fanout version=1
    expect(PromptRepository.insert).toHaveBeenCalledWith("t2", 1, "master-v4");
    expect(res).toMatchObject({ master_version: 4 });
  });
});
