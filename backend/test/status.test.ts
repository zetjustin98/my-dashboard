import request from "supertest";
import app from "../src/app";
import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("axios", () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: {} }),
  },
}));

vi.mock("repositories/user-repository", () => ({
  UserRepository: {
    findByUsername: vi.fn(async (username: string) => ({
      id: 1,
      username,
      role: "admin",
      tenant: null,
    })),
  },
}));

describe("GET /api/status", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("trả về mlflow_ok=true và user theo header x-username", async () => {
    const res = await request(app)
      .get("/api/status")
      .set("x-username", "alice");

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("mlflow_ok", true);
    expect(res.body).toHaveProperty("user");
    expect(res.body.user).toMatchObject({ username: "alice", role: "admin" });
  });
});
