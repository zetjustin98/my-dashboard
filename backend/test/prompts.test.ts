import request from "supertest";
import app from "../src/app";
import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("repositories/user-repository", () => ({
  UserRepository: {
    findByUsername: vi.fn(async (username: string) => ({
      id: 2,
      username,
      role: "orgs",
      tenant: "tenant-1",
    })),
  },
}));

vi.mock("services/prompts", () => ({
  getCurrentPromptForTenant: vi.fn(async (tenant: string) => ({ id: 10, tenant, content: "prompt-tenant" })),
  getAdminPromptOverview: vi.fn(async () => ({ total: 1, versions: [] })),
  customizePrompt: vi.fn(),
  createNewMasterVersion: vi.fn(),
}));

describe("GET /api/prompts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("orgs nhận được prompt theo tenant", async () => {
    const res = await request(app)
      .get("/api/prompts")
      .set("x-username", "bob");

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("tenant", "tenant-1");
    expect(res.body).toHaveProperty("prompt");
    expect(res.body.prompt).toMatchObject({ content: "prompt-tenant" });
  });
});
