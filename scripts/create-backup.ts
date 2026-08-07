import "dotenv/config";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { cp, mkdir, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";
import pg from "pg";

const workspace = process.cwd();
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const backupRoot = path.join(workspace, "backups", stamp);
const databaseUrl = process.env.DATABASE_URL ?? "";
if (!databaseUrl) throw new Error("DATABASE_URL is required.");

function safeName(value: string) {
  return value.replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").replace(/\s+/g, "-").slice(0, 80) || "untitled";
}

async function listFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(fullPath) : [fullPath];
  }));
  return nested.flat();
}

async function main() {
  const connection = new URL(databaseUrl);
  const database = connection.pathname.slice(1);
  const user = decodeURIComponent(connection.username);
  await mkdir(path.join(backupRoot, "exports", "diary"), { recursive: true });

  const dump = spawnSync("docker", ["compose", "exec", "-T", "postgres", "pg_dump", "--clean", "--if-exists", "--no-owner", "-U", user, "-d", database], { cwd: workspace, encoding: "buffer", maxBuffer: 256 * 1024 * 1024 });
  if (dump.status !== 0) throw new Error(`pg_dump failed: ${dump.stderr?.toString("utf8") || "unknown error"}`);
  await writeFile(path.join(backupRoot, "database.sql.gz"), gzipSync(dump.stdout));

  const pool = new pg.Pool({ connectionString: databaseUrl });
  const diaries = (await pool.query("SELECT * FROM diary_entries ORDER BY recorded_at")).rows;
  const diaryRevisions = (await pool.query("SELECT * FROM diary_revisions ORDER BY created_at")).rows;
  const projects = (await pool.query("SELECT * FROM projects ORDER BY sort_order, updated_at")).rows;
  const projectNotes = (await pool.query("SELECT * FROM project_notes ORDER BY updated_at")).rows;
  const profiles = (await pool.query("SELECT * FROM profiles ORDER BY created_at")).rows;
  const albums = (await pool.query("SELECT * FROM albums ORDER BY created_at")).rows;
  const photos = (await pool.query("SELECT p.*, original.storage_key AS original_storage_key, thumbnail.storage_key AS thumbnail_storage_key FROM photos p JOIN media_assets original ON original.id = p.original_asset_id LEFT JOIN media_assets thumbnail ON thumbnail.id = p.thumbnail_asset_id ORDER BY p.created_at")).rows;
  await pool.end();

  await writeFile(path.join(backupRoot, "exports", "diary.json"), JSON.stringify(diaries, null, 2), "utf8");
  await writeFile(path.join(backupRoot, "exports", "projects.json"), JSON.stringify(projects, null, 2), "utf8");
  await writeFile(path.join(backupRoot, "exports", "photos.json"), JSON.stringify(photos, null, 2), "utf8");
  await writeFile(path.join(backupRoot, "exports", "content.json"), JSON.stringify({ profiles, projects, projectNotes, diaries, diaryRevisions, albums, photos }, null, 2), "utf8");
  for (const entry of diaries) {
    const frontMatter = [`---`, `id: ${entry.id}`, `recorded_at: ${entry.recorded_at.toISOString()}`, `status: ${entry.status}`, `mood: ${entry.mood ?? ""}`, `---`, "", `# ${entry.title}`, "", entry.body, ""].join("\n");
    await writeFile(path.join(backupRoot, "exports", "diary", `${entry.recorded_at.toISOString().slice(0, 10)}-${safeName(entry.title)}-${entry.id}.md`), frontMatter, "utf8");
  }

  const mediaRoot = path.resolve(process.env.MEDIA_ROOT ?? path.join(workspace, "data", "media"));
  try {
    await cp(mediaRoot, path.join(backupRoot, "media"), { recursive: true, errorOnExist: false });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }

  const files = await listFiles(backupRoot);
  const manifestFiles = await Promise.all(files.map(async (file) => {
    const buffer = await import("node:fs/promises").then(({ readFile }) => readFile(file));
    return { path: path.relative(backupRoot, file).replace(/\\/g, "/"), bytes: (await stat(file)).size, sha256: createHash("sha256").update(buffer).digest("hex") };
  }));
  const manifest = { version: 1, createdAt: new Date().toISOString(), database, counts: { profiles: profiles.length, diaries: diaries.length, diaryRevisions: diaryRevisions.length, projects: projects.length, projectNotes: projectNotes.length, albums: albums.length, photos: photos.length }, files: manifestFiles };
  await writeFile(path.join(backupRoot, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
  console.log(JSON.stringify({ ok: true, backup: backupRoot, ...manifest.counts, files: manifestFiles.length }));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
