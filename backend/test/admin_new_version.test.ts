import request from "supertest";
import app from "../src/app";
import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("repositories/user-repository", () => ({
  UserRepository: {
    findByUsername: vi.fn(async (username: string) => ({
      id: 40,
      username,
      role: "admin",
      tenant: null,
    })),
  },
}));

vi.mock("services/prompts", () => ({
  createNewMasterVersion: vi.fn(async (content: string) => ({ master_version: 2, content })),
  getAdminPromptOverview: vi.fn(),
  getCurrentPromptForTenant: vi.fn(),
  customizePrompt: vi.fn(),
}));

import { UserRepository } from "repositories/user-repository";
import { createNewMasterVersion } from "services/prompts";

describe("POST /api/admin/prompts/new-version", () => {
  beforeEach(() => vi.clearAllMocks());

  it("admin OK 201 khi có content", async () => {
    UserRepository.findByUsername.mockResolvedValueOnce({ id: 41, username: "a", role: "admin", tenant: null });
    const res = await request(app)
      .post("/api/admin/prompts/new-version")
      .set("x-username", "a")
      .send({ content: "master v+1" });
    expect(res.status).toBe(201);
    expect(createNewMasterVersion).toHaveBeenCalledWith("master v+1");
  });

  it("admin 400 khi thiếu content", async () => {
    UserRepository.findByUsername.mockResolvedValueOnce({ id: 42, username: "a", role: "admin", tenant: null });
    const res = await request(app)
      .post("/api/admin/prompts/new-version")
      .set("x-username", "a")
      .send({ content: "  " });
    expect(res.status).toBe(400);
  });

  it("orgs 403", async () => {
    UserRepository.findByUsername.mockResolvedValueOnce({ id: 43, username: "o", role: "orgs", tenant: "t1" });
    const res = await request(app)
      .post("/api/admin/prompts/new-version")
      .set("x-username", "o")
      .send({ content: "x" });
    expect(res.status).toBe(403);
  });
});
