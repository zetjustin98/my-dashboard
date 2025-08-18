import request from "supertest";
import app from "../src/app";
import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("repositories/user-repository", () => ({
  UserRepository: {
    findByUsername: vi.fn(async (username: string) => ({
      id: 50,
      username,
      role: "orgs",
      tenant: "tenant-z",
    })),
  },
}));

// No need to mock services here because request should fail before hitting them

describe("POST /api/feedback validation", () => {
  beforeEach(() => vi.clearAllMocks());

  it("400 khi thiếu run_id", async () => {
    const res = await request(app)
      .post("/api/feedback")
      .set("x-username", "o")
      .send({ message: "hi" });
    expect(res.status).toBe(400);
  });

  it("400 khi thiếu message", async () => {
    const res = await request(app)
      .post("/api/feedback")
      .set("x-username", "o")
      .send({ run_id: "r1" });
    expect(res.status).toBe(400);
  });
});
