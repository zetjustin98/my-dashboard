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
}
