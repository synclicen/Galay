import { PrismaClient } from "@prisma/client";

// ============================================================
// ADAPTIVE PRISMA CLIENT (Prisma 7+)
// ============================================================
// Prisma 7+ requires a driver adapter. We use:
// - @prisma/adapter-libsql for local Node.js dev (file: URL)
// - @prisma/adapter-d1 for Cloudflare Workers production
//
// IMPORTANT: In Cloudflare Workers via OpenNext, D1 binding is accessible
// via globalThis[Symbol.for("__cloudflare-context__")].env.DB (NOT process.env.DB,
// because OpenNext's populateProcessEnv only copies string values).
// ============================================================

interface CloudflareContext {
  env: {
    DB: D1Database;
    [key: string]: unknown;
  };
}

function getD1Binding(): D1Database | null {
  try {
    // OpenNext puts env bindings on globalThis via this symbol
    const ctx = (globalThis as unknown as {
      [k: symbol]: CloudflareContext | undefined;
    })[Symbol.for("__cloudflare-context__")];
    if (ctx && ctx.env && ctx.env.DB) {
      const db = ctx.env.DB;
      if (typeof (db as { prepare?: unknown }).prepare === "function") {
        return db;
      }
    }
  } catch {}
  return null;
}

function createPrismaClient(): PrismaClient {
  const d1Binding = getD1Binding();
  if (d1Binding) {
    // Cloudflare Workers — use D1 adapter with edge build of Prisma Client
    // (edge build uses WASM that Workers can run, instead of native binary)
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaD1 } = require("@prisma/adapter-d1") as typeof import("@prisma/adapter-d1");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaClient: EdgePrismaClient } = require("@prisma/client/edge") as typeof import("@prisma/client/edge");
    const adapter = new PrismaD1(d1Binding);
    return new EdgePrismaClient({ adapter, log: [] } as ConstructorParameters<typeof EdgePrismaClient>[0]);
  }

  // Local Node.js dev — use libSQL adapter with file: URL
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PrismaLibSql } = require("@prisma/adapter-libsql") as typeof import("@prisma/adapter-libsql");
  const dbUrl = process.env.DATABASE_URL || "file:./db/custom.db";
  const libsqlUrl = dbUrl.startsWith("file:") ? dbUrl : `file:${dbUrl}`;
  const adapter = new PrismaLibSql({ url: libsqlUrl });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV !== "production" ? ["error", "warn"] : ["error"],
  } as ConstructorParameters<typeof PrismaClient>[0]);
}

let cachedClient: PrismaClient | null = null;

export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    if (!cachedClient) {
      cachedClient = createPrismaClient();
    }
    const value = (cachedClient as Record<string | symbol, unknown>)[prop];
    if (typeof value === "function") {
      return value.bind(cachedClient);
    }
    return value;
  },
}) as PrismaClient;

if (process.env.NODE_ENV !== "production") {
  const g = globalThis as unknown as { __prismaClient?: PrismaClient };
  if (g.__prismaClient) {
    cachedClient = g.__prismaClient;
  } else {
    cachedClient = createPrismaClient();
    g.__prismaClient = cachedClient;
  }
}
