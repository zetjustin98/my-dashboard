import request from "supertest";
import app from "../src/app";
import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("repositories/user-repository", () => ({
  UserRepository: {
    findByUsername: vi.fn(async (username: string) => ({
      id: 30,
      username,
      role: "orgs",
      tenant: "tenant-x",
    })),
  },
}));

vi.mock("services/prompts", () => ({
  customizePrompt: vi.fn(async (tenant: string, content: string) => ({ tenant, version: 2, content })),
  getCurrentPromptForTenant: vi.fn(),
  getAdminPromptOverview: vi.fn(),
  createNewMasterVersion: vi.fn(),
}));

import { UserRepository } from "repositories/user-repository";
import { customizePrompt } from "services/prompts";

describe("POST /api/prompts/customize", () => {
  beforeEach(() => vi.clearAllMocks());

  it("orgs OK 201 khi có content", async () => {
    UserRepository.findByUsername.mockResolvedValueOnce({ id: 31, username: "o", role: "orgs", tenant: "tenant-x" });
    const res = await request(app)
      .post("/api/prompts/customize")
      .set("x-username", "o")
      .send({ content: "new tenant prompt" });
    expect(res.status).toBe(201);
    expect(customizePrompt).toHaveBeenCalledWith("tenant-x", "new tenant prompt");
  });

  it("orgs 400 khi thiếu content", async () => {
    UserRepository.findByUsername.mockResolvedValueOnce({ id: 32, username: "o", role: "orgs", tenant: "tenant-x" });
    const res = await request(app)
      .post("/api/prompts/customize")
      .set("x-username", "o")
      .send({ content: "  " });
    expect(res.status).toBe(400);
  });

  it("guest 403", async () => {
    UserRepository.findByUsername.mockResolvedValueOnce({ id: 33, username: "g", role: "guest", tenant: null });
    const res = await request(app)
      .post("/api/prompts/customize")
      .set("x-username", "g")
      .send({ content: "x" });
    expect(res.status).toBe(403);
  });
});
