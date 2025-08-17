import { PrismaClient } from "../generated/prisma";

// Singleton PrismaClient để tái sử dụng kết nối
let prisma: PrismaClient | undefined;

export function getPrisma() {
  if (!prisma) {
    prisma = new PrismaClient();
  }
  return prisma;
}
