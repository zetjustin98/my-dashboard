import request from "supertest";
import app from "../src/app";
import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("repositories/user-repository", () => ({
  UserRepository: {
    findByUsername: vi.fn(async (username: string) => ({
      id: 20,
      username,
      role: "guest",
      tenant: null,
    })),
  },
}));

vi.mock("services/mlflow", () => ({
  fetchRuns: vi.fn(async (_tenant?: string) => ({ data: [{ run_id: "r-guest" }] })),
  getRunTenant: vi.fn(),
}));

import { UserRepository } from "repositories/user-repository";
import { fetchRuns } from "services/mlflow";

describe("RBAC /api/runs guest/admin", () => {
  beforeEach(() => vi.clearAllMocks());

  it("guest xem runs (fetchRuns được gọi với undefined)", async () => {
    UserRepository.findByUsername.mockResolvedValueOnce({ id: 21, username: "g", role: "guest", tenant: null });
    const res = await request(app).get("/api/runs").set("x-username", "g");
    expect(res.status).toBe(200);
    expect(fetchRuns).toHaveBeenCalledWith(undefined);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it("admin xem tất cả runs (fetchRuns(undefined))", async () => {
    UserRepository.findByUsername.mockResolvedValueOnce({ id: 22, username: "a", role: "admin", tenant: null });
    const res = await request(app).get("/api/runs").set("x-username", "a");
    expect(res.status).toBe(200);
    expect(fetchRuns).toHaveBeenCalledWith(undefined);
  });
});
