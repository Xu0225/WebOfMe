import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

export type BackupManifest = { version: number; createdAt: string; files: Array<{ path: string; bytes: number; sha256: string }> };

export async function verifyBackup(backupDirectory: string) {
  const root = path.resolve(backupDirectory);
  const manifest = JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8")) as BackupManifest;
  if (manifest.version !== 1 || !Array.isArray(manifest.files)) throw new Error("Unsupported or invalid backup manifest.");
  for (const expected of manifest.files) {
    const file = path.resolve(root, expected.path);
    if (file !== root && !file.startsWith(`${root}${path.sep}`)) throw new Error(`Unsafe manifest path: ${expected.path}`);
    const data = await readFile(file);
    const info = await stat(file);
    const digest = createHash("sha256").update(data).digest("hex");
    if (info.size !== expected.bytes || digest !== expected.sha256) throw new Error(`Backup verification failed: ${expected.path}`);
  }
  return { root, manifest };
}

if (process.argv[1]?.endsWith("verify-backup.ts")) {
  const directory = process.argv[2];
  if (!directory) throw new Error("Usage: pnpm backup:verify <backup-directory>");
  verifyBackup(directory).then(({ root, manifest }) => console.log(JSON.stringify({ ok: true, backup: root, files: manifest.files.length }))).catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
}
