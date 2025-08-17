import { getPrisma } from "lib/prisma";

export class UserRepository {
  static async findByUsername(username: string) {
    const prisma = getPrisma();
    return prisma.users.findUnique({ where: { username } });
  }
}
