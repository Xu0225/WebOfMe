import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as contentSchema from "@/modules/content/schema";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required");

const globalForDb = globalThis as unknown as { webofmePool?: Pool };
const pool = globalForDb.webofmePool ?? new Pool({ connectionString: databaseUrl, max: 10 });
if (process.env.NODE_ENV !== "production") globalForDb.webofmePool = pool;

export const db = drizzle({ client: pool, schema: contentSchema });
