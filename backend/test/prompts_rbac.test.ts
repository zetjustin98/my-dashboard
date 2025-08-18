import request from "supertest";
import app from "../src/app";
import { vi, describe, it, expect, beforeEach } from "vitest";

// Default mock for UserRepository, will be overridden per-test via mockImplementationOnce
vi.mock("repositories/user-repository", () => ({
  UserRepository: {
    findByUsername: vi.fn(async (username: string) => ({
      id: 100,
      username,
      role: "guest",
      tenant: null,
    })),
  },
}));

vi.mock("services/prompts", () => ({
  getCurrentPromptForTenant: vi.fn(async (tenant: string) => ({ id: 10, tenant, content: "prompt-tenant" })),
  getAdminPromptOverview: vi.fn(async () => ({ master: { id: 1, tenant: "master", content: "m" }, tenants: [] })),
  customizePrompt: vi.fn(),
  createNewMasterVersion: vi.fn(),
}));

import { UserRepository } from "repositories/user-repository";
import { getAdminPromptOverview } from "services/prompts";

describe("RBAC /api/prompts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("guest bị chặn truy cập prompts (403)", async () => {
    // mock guest
    UserRepository.findByUsername.mockResolvedValueOnce({ id: 1, username: "guest", role: "guest", tenant: null });
    const res = await request(app).get("/api/prompts").set("x-username", "guest");
    expect(res.status).toBe(403);
  });

  it("admin truy cập overview prompts", async () => {
    UserRepository.findByUsername.mockResolvedValueOnce({ id: 2, username: "admin", role: "admin", tenant: null });
    const res = await request(app).get("/api/prompts").set("x-username", "admin");
    expect(res.status).toBe(200);
    expect(getAdminPromptOverview).toHaveBeenCalled();
    expect(res.body).toHaveProperty("master");
  });
});
