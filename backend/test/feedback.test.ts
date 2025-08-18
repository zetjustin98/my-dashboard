import request from "supertest";
import app from "../src/app";
import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("repositories/user-repository", () => ({
  UserRepository: {
    findByUsername: vi.fn(async (username: string) => ({
      id: 3,
      username,
      role: "orgs",
      tenant: "tenant-1",
    })),
  },
}));

vi.mock("services/mlflow", () => ({
  getRunTenant: vi.fn(async (_runId: string) => "tenant-1"),
  fetchRuns: vi.fn(),
}));

vi.mock("repositories/feedback-repository", () => ({
  FeedbackRepository: {
    create: vi.fn(async ({ run_id, user_id, tenant, message }) => ({
      id: 999,
      run_id,
      user_id,
      tenant,
      message,
    })),
    
    countsByRun: vi.fn(),
  },
}));

describe("POST /api/feedback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("orgs gửi feedback hợp lệ -> 201", async () => {
    const payload = { run_id: "r-123", message: "looks good" };
    const res = await request(app)
      .post("/api/feedback")
      .set("x-username", "carol")
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id", 999);
  });
});
