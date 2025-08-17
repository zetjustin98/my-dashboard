import { getPrisma } from "lib/prisma";

export class PromptRepository {
  static async getLatestByTenant(tenant: string) {
    const prisma = getPrisma();
    return prisma.prompts.findFirst({
      where: { tenant },
      orderBy: { version: "desc" },
    });
  }

  static async getMasterLatest() {
    const prisma = getPrisma();
    return prisma.prompts.findFirst({
      where: { tenant: "master" },
      orderBy: { version: "desc" },
    });
  }

  static async getNextVersionForTenant(tenant: string) {
    const prisma = getPrisma();
    const agg = await prisma.prompts.aggregate({
      where: { tenant },
      _max: { version: true },
    });
    return (agg._max.version || 0) + 1;
  }

  static async insert(tenant: string, version: number, content: string) {
    const prisma = getPrisma();
    return prisma.prompts.create({ data: { tenant, version, content } });
  }

  static async listDistinctTenantsFromUsers(): Promise<string[]> {
    const prisma = getPrisma();
    const rows = await prisma.users.findMany({
      where: { tenant: { not: null } },
      distinct: ["tenant"],
      select: { tenant: true },
    });
    return rows.map((r) => r.tenant!).filter(Boolean);
  }
}
