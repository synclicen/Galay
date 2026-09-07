// Prisma 7+ config file
// https://pris.ly/d/config-datasource

import path from "node:path";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  migrations: {
    path: path.join("prisma", "migrations"),
  },
  // For local dev SQLite. Production uses D1 adapter (see src/lib/db.ts).
  datasource: {
    url: process.env.DATABASE_URL || "file:./db/custom.db",
  },
});
