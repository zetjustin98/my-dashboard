import request from "supertest";
import app from "../src/app";
import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("repositories/user-repository", () => ({
  UserRepository: {
    findByUsername: vi.fn(async (username: string) => ({
      id: 5,
      username,
      role: "guest",
      tenant: null,
    })),
  },
}));

vi.mock("services/mlflow", () => ({
  getRunTenant: vi.fn(async (_runId: string) => "tenant-1"),
  fetchRuns: vi.fn(),
}));

vi.mock("repositories/feedback-repository", () => ({
  FeedbackRepository: {
    create: vi.fn(async ({ run_id, user_id, tenant, message }) => ({ id: 101, run_id, user_id, tenant, message })),
    countsByRun: vi.fn(async () => [{ run_id: "r-1", count: 3 }]),
  },
}));

import { UserRepository } from "repositories/user-repository";
import { getRunTenant } from "services/mlflow";

describe("RBAC /api/feedback", () => {
  beforeEach(() => vi.clearAllMocks());

  it("guest bị chặn POST /api/feedback (403)", async () => {
    UserRepository.findByUsername.mockResolvedValueOnce({ id: 10, username: "g", role: "guest", tenant: null });
    const res = await request(app).post("/api/feedback").set("x-username", "g").send({ run_id: "r-1", message: "m" });
    expect(res.status).toBe(403);
  });

  it("admin có thể xem /api/feedback/counts", async () => {
    UserRepository.findByUsername.mockResolvedValueOnce({ id: 11, username: "a", role: "admin", tenant: null });
    const res = await request(app).get("/api/feedback/counts").set("x-username", "a");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("orgs bị từ chối nếu run không thuộc tenant của mình", async () => {
    // userContext + handler: 2 lần tra user -> cả hai đều phải trả về orgs
    UserRepository.findByUsername
      .mockResolvedValueOnce({ id: 12, username: "o", role: "orgs", tenant: "tenant-1" })
      .mockResolvedValueOnce({ id: 12, username: "o", role: "orgs", tenant: "tenant-1" });
    // Mock MLflow trả về tenant khác
    getRunTenant.mockResolvedValueOnce("tenant-2");
    const res = await request(app)
      .post("/api/feedback")
      .set("x-username", "o")
      .send({ run_id: "r-x", message: "hi" });
    expect(res.status).toBe(403);
  });
});
