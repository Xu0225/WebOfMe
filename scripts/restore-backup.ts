import "dotenv/config";
import { spawnSync } from "node:child_process";
import { cp, mkdir, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { verifyBackup } from "./verify-backup";

async function main() {
  const backupDirectory = process.argv[2];
  if (!backupDirectory || !process.argv.includes("--confirm")) throw new Error("Usage: pnpm backup:restore <backup-directory> --confirm (requires RESTORE_DATABASE_URL and RESTORE_MEDIA_ROOT)");
  const sourceUrl = process.env.DATABASE_URL;
  const targetUrl = process.env.RESTORE_DATABASE_URL;
  const mediaTargetValue = process.env.RESTORE_MEDIA_ROOT;
  if (!sourceUrl || !targetUrl || !mediaTargetValue) throw new Error("DATABASE_URL, RESTORE_DATABASE_URL and RESTORE_MEDIA_ROOT are required.");
  if (targetUrl === sourceUrl) throw new Error("Refusing to overwrite the active DATABASE_URL.");
  const target = new URL(targetUrl);
  const database = target.pathname.slice(1);
  const user = decodeURIComponent(target.username);
  if (!database || !user) throw new Error("RESTORE_DATABASE_URL is invalid.");
  const { root, manifest } = await verifyBackup(backupDirectory);
  const sql = gunzipSync(await readFile(path.join(root, "database.sql.gz")));
  const restored = spawnSync("docker", ["compose", "exec", "-T", "postgres", "psql", "-v", "ON_ERROR_STOP=1", "-U", user, "-d", database], { cwd: process.cwd(), input: sql, encoding: "buffer", maxBuffer: 256 * 1024 * 1024 });
  if (restored.status !== 0) throw new Error(`psql restore failed: ${restored.stderr?.toString("utf8") || "unknown error"}`);
  const mediaTarget = path.resolve(mediaTargetValue);
  await mkdir(mediaTarget, { recursive: true });
  if ((await readdir(mediaTarget)).length) throw new Error("RESTORE_MEDIA_ROOT must be an empty directory.");
  const mediaSource = path.join(root, "media");
  try { await cp(mediaSource, mediaTarget, { recursive: true, errorOnExist: true }); } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  console.log(JSON.stringify({ ok: true, backup: root, database, mediaTarget, filesVerified: manifest.files.length }));
}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
