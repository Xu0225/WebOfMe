import "server-only";
import { ZipArchive } from "archiver";
import { desc, eq } from "drizzle-orm";
import { createReadStream } from "node:fs";
import { access } from "node:fs/promises";
import path from "node:path";
import { PassThrough, Readable } from "node:stream";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { siteName } from "@/lib/site-brand";
import { albums, diaryEntries, diaryRevisions, knowledgeDocuments, mediaAssets, pageViews, photos, profiles, projectNotes, projects } from "./schema";

export async function readPortableContent() {
  const [profileRows, projectRows, noteRows, diaryRows, revisionRows, albumRows, photoRows, knowledgeRows, analyticsRows] = await Promise.all([
    db.select().from(profiles),
    db.select().from(projects),
    db.select().from(projectNotes),
    db.select().from(diaryEntries).orderBy(desc(diaryEntries.recordedAt)),
    db.select().from(diaryRevisions).orderBy(desc(diaryRevisions.createdAt)),
    db.select().from(albums).orderBy(desc(albums.updatedAt)),
    db.select({ id: photos.id, albumId: photos.albumId, title: photos.title, description: photos.description, visibility: photos.visibility, takenAt: photos.takenAt, metadata: photos.metadata, sortOrder: photos.sortOrder, createdAt: photos.createdAt, originalAssetId: photos.originalAssetId, originalStorageKey: mediaAssets.storageKey, originalMimeType: mediaAssets.mimeType, originalByteSize: mediaAssets.byteSize, originalSha256: mediaAssets.sha256, thumbnailAssetId: photos.thumbnailAssetId }).from(photos).innerJoin(mediaAssets, eq(mediaAssets.id, photos.originalAssetId)).orderBy(desc(photos.createdAt)),
    db.select().from(knowledgeDocuments).orderBy(desc(knowledgeDocuments.updatedAt)),
    db.select().from(pageViews).orderBy(desc(pageViews.day)),
  ]);
  return { version: 1, exportedAt: new Date().toISOString(), profiles: profileRows, projects: projectRows, projectNotes: noteRows, diaries: diaryRows, diaryRevisions: revisionRows, albums: albumRows, photos: photoRows, knowledgeDocuments: knowledgeRows, pageViews: analyticsRows };
}

export async function getExportSummary() {
  await verifySession();
  const data = await readPortableContent();
  return { profiles: data.profiles.length, projects: data.projects.length, notes: data.projectNotes.length, diaries: data.diaries.length, revisions: data.diaryRevisions.length, albums: data.albums.length, photos: data.photos.length };
}

export function diariesAsMarkdown(data: Awaited<ReturnType<typeof readPortableContent>>) {
  if (!data.diaries.length) return `# ${siteName} 日记导出\n\n暂无日记。\n`;
  return [`# ${siteName} 日记导出`, ``, `导出时间：${data.exportedAt}`, ``, ...data.diaries.flatMap((entry) => [
    `---`,
    `id: ${entry.id}`,
    `title: ${JSON.stringify(entry.title)}`,
    `recorded_at: ${entry.recordedAt.toISOString()}`,
    `status: ${entry.status}`,
    `visibility: ${entry.visibility}`,
    `mood: ${JSON.stringify(entry.mood ?? "")}`,
    `tags: ${JSON.stringify(entry.tags)}`,
    `---`,
    ``,
    `# ${entry.title}`,
    ``,
    entry.body,
    ``,
  ])].join("\n");
}

function csvCell(value: unknown) {
  const text = value == null ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function photosAsCsv(data: Awaited<ReturnType<typeof readPortableContent>>, origin: string) {
  const headers = ["id", "title", "visibility", "album_id", "taken_at", "created_at", "mime_type", "bytes", "sha256", "original_url", "storage_key"];
  const rows = data.photos.map((photo) => [photo.id, photo.title, photo.visibility, photo.albumId, photo.takenAt?.toISOString(), photo.createdAt.toISOString(), photo.originalMimeType, photo.originalByteSize, photo.originalSha256, `${origin}/api/media/${photo.originalAssetId}`, photo.originalStorageKey]);
  return `\uFEFF${[headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}

function safeFilename(value: string) {
  return value.replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").replace(/\s+/g, "-").slice(0, 90) || "untitled";
}

export async function createPortableArchive(data: Awaited<ReturnType<typeof readPortableContent>>, origin: string, signal?: AbortSignal) {
  const output = new PassThrough();
  const archive = new ZipArchive({ zlib: { level: 6 } });
  archive.on("error", (error: Error) => output.destroy(error));
  signal?.addEventListener("abort", () => archive.abort(), { once: true });
  archive.pipe(output);
  archive.append(JSON.stringify(data, null, 2), { name: "content/content.json" });
  archive.append(diariesAsMarkdown(data), { name: "content/diaries.md" });
  archive.append(photosAsCsv(data, origin), { name: "content/photos.csv" });

  const mediaRoot = path.resolve(/*turbopackIgnore: true*/ process.env.MEDIA_ROOT ?? path.join(process.cwd(), "data", "media"));
  const missing: string[] = [];
  for (const photo of data.photos) {
    const file = path.resolve(mediaRoot, photo.originalStorageKey);
    if (file !== mediaRoot && !file.startsWith(`${mediaRoot}${path.sep}`)) { missing.push(`${photo.id}: unsafe storage key`); continue; }
    try {
      await access(file);
      const extension = path.extname(photo.originalStorageKey).slice(0, 12);
      archive.append(createReadStream(/*turbopackIgnore: true*/ file), { name: `photos/original/${safeFilename(photo.title || "photo")}-${photo.id}${extension}`, store: true });
    } catch { missing.push(`${photo.id}: file missing`); }
  }
  archive.append([`${siteName} portable archive`, `Exported: ${data.exportedAt}`, `Profiles: ${data.profiles.length}`, `Projects: ${data.projects.length}`, `Diaries: ${data.diaries.length}`, `Photos: ${data.photos.length}`, "", "content/content.json  Structured content", "content/diaries.md   Diary Markdown", "content/photos.csv     Original photo manifest", "photos/original/       Original media files", "", missing.length ? `Missing files:\n${missing.join("\n")}` : "All referenced original media files were included.", ""].join("\n"), { name: "README.txt" });
  void archive.finalize().catch((error: Error) => output.destroy(error));
  return Readable.toWeb(output) as ReadableStream<Uint8Array>;
}
