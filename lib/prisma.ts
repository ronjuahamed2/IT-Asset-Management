import { PrismaClient } from "@prisma/client";

declare global {
  var prismaGlobal: PrismaClient | undefined;
}

export function isMssqlConfigured(): boolean {
  const url = (process.env.DATABASE_URL || "").trim().toLowerCase();
  return url.startsWith("sqlserver://");
}

export function getPrisma(): PrismaClient {
  if (!globalThis.prismaGlobal) {
    globalThis.prismaGlobal = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }
  return globalThis.prismaGlobal;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrisma() as any;
    const val = client[prop];
    return typeof val === "function" ? val.bind(client) : val;
  },
});

export default prisma;
