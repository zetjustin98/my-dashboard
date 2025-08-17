import { PrismaClient } from "../src/generated/prisma";

const prisma = new PrismaClient();

async function main() {
  // Seed users
  const users = [
    { username: "guest", role: "guest" as const, tenant: null as string | null },
    { username: "alice", role: "orgs" as const, tenant: "acme" },
    { username: "bob", role: "orgs" as const, tenant: "beta" },
    { username: "admin", role: "admin" as const, tenant: null as string | null },
  ];
  for (const u of users) {
    await prisma.users.upsert({
      where: { username: u.username },
      update: { role: u.role, tenant: u.tenant },
      create: { username: u.username, role: u.role, tenant: u.tenant },
    });
  }

  // Ensure master prompt v1 exists
  const master = await prisma.prompts.findFirst({ where: { tenant: "master" }, orderBy: { version: "desc" } });
  if (!master) {
    await prisma.prompts.create({ data: { tenant: "master", version: 1, content: "Default master prompt v1" } });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
