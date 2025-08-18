import request from "supertest";
import app from "../src/app";
import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("repositories/user-repository", () => ({
  UserRepository: {
    findByUsername: vi.fn(async (username: string) => ({
      id: 4,
      username,
      role: "orgs",
      tenant: "tenant-abc",
    })),
  },
}));

vi.mock("services/mlflow", () => ({
  fetchRuns: vi.fn(async (tenant?: string) => ({
    data: [{ run_id: "r-1", tenant: tenant ?? null }],
  })),
  getRunTenant: vi.fn(),
}));

describe("GET /api/runs", () => {
  beforeEach(() => vi.clearAllMocks());

  it("orgs chỉ lấy run theo tenant của mình", async () => {
    const res = await request(app)
      .get("/api/runs")
      .set("x-username", "dave");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data[0]).toMatchObject({ run_id: "r-1", tenant: "tenant-abc" });
  });
});
