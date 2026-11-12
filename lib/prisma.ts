/* eslint-disable */
// lib/prisma.ts
// Prisma Client helper for Local SQL Database connectivity

let prismaInstance: any = null;

try {
  const { PrismaClient } = require("@prisma/client");
  
  if (PrismaClient) {
    const globalObj = globalThis as any;
    prismaInstance =
      globalObj.prismaGlobal ??
      new PrismaClient({
        log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
      });

    if (process.env.NODE_ENV !== "production") {
      globalObj.prismaGlobal = prismaInstance;
    }
  }
} catch (e) {
  // Prisma client will be generated when user runs 'npx prisma generate' locally
}

export const prisma = prismaInstance;
export default prisma;
