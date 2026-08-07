import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { albums, diaryEntries, diaryRevisions, knowledgeDocuments, mediaAssets, photos, profiles, projectNotes, projects } from "./schema";

export async function readPortableContent() {
  const [profileRows, projectRows, noteRows, diaryRows, revisionRows, albumRows, photoRows, knowledgeRows] = await Promise.all([
    db.select().from(profiles),
    db.select().from(projects),
    db.select().from(projectNotes),
    db.select().from(diaryEntries).orderBy(desc(diaryEntries.recordedAt)),
    db.select().from(diaryRevisions).orderBy(desc(diaryRevisions.createdAt)),
    db.select().from(albums).orderBy(desc(albums.updatedAt)),
    db.select({ id: photos.id, albumId: photos.albumId, title: photos.title, description: photos.description, visibility: photos.visibility, takenAt: photos.takenAt, metadata: photos.metadata, sortOrder: photos.sortOrder, createdAt: photos.createdAt, originalAssetId: photos.originalAssetId, originalStorageKey: mediaAssets.storageKey, originalMimeType: mediaAssets.mimeType, originalByteSize: mediaAssets.byteSize, originalSha256: mediaAssets.sha256, thumbnailAssetId: photos.thumbnailAssetId }).from(photos).innerJoin(mediaAssets, eq(mediaAssets.id, photos.originalAssetId)).orderBy(desc(photos.createdAt)),
    db.select().from(knowledgeDocuments).orderBy(desc(knowledgeDocuments.updatedAt)),
  ]);
  return { version: 1, exportedAt: new Date().toISOString(), profiles: profileRows, projects: projectRows, projectNotes: noteRows, diaries: diaryRows, diaryRevisions: revisionRows, albums: albumRows, photos: photoRows, knowledgeDocuments: knowledgeRows };
}

export async function getExportSummary() {
  await verifySession();
  const data = await readPortableContent();
  return { profiles: data.profiles.length, projects: data.projects.length, notes: data.projectNotes.length, diaries: data.diaries.length, revisions: data.diaryRevisions.length, albums: data.albums.length, photos: data.photos.length };
}

export function diariesAsMarkdown(data: Awaited<ReturnType<typeof readPortableContent>>) {
  if (!data.diaries.length) return "# WebOfXu 日记导出\n\n暂无日记。\n";
  return [`# WebOfXu 日记导出`, ``, `导出时间：${data.exportedAt}`, ``, ...data.diaries.flatMap((entry) => [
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
