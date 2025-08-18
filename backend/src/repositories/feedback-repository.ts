import { getPrisma } from "lib/prisma";

export class FeedbackRepository {
  static async create(params: { run_id: string; user_id: number; tenant: string; message: string }) {
    const prisma = getPrisma();
    const row = await prisma.feedbacks.create({ data: params });
    return row;
  }

  static async countsByRun() {
    const prisma = getPrisma();
    const rows = await prisma.feedbacks.groupBy({
      by: ["run_id"],
      _count: { _all: true },
    });
    rows.sort((a, b) => (b._count?._all ?? 0) - (a._count?._all ?? 0));
    return rows.map((r) => ({ run_id: r.run_id, count: r._count?._all ?? 0 }));
  }

  // List feedbacks for a specific run (newest first), including username
  static async listByRun(run_id: string) {
    const prisma = getPrisma();
    const rows = await prisma.feedbacks.findMany({
      where: { run_id },
      orderBy: { created_at: "desc" },
      include: { users: true },
    });
    return rows.map((r) => ({
      id: r.id,
      run_id: r.run_id,
      tenant: r.tenant,
      message: r.message,
      created_at: r.created_at,
      user: { id: r.users.id, username: r.users.username },
    }));
  }

  // Recent feedbacks across all runs (admin usage)
  static async recent(limit = 20) {
    const prisma = getPrisma();
    const rows = await prisma.feedbacks.findMany({
      orderBy: { created_at: "desc" },
      take: limit,
      include: { users: true },
    });
    return rows.map((r) => ({
      id: r.id,
      run_id: r.run_id,
      tenant: r.tenant,
      message: r.message,
      created_at: r.created_at,
      user: { id: r.users.id, username: r.users.username },
    }));
  }
}
