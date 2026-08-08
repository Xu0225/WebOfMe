import "dotenv/config";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import sharp from "sharp";
import { diaryEntries, mediaAssets, photos } from "../src/modules/content/schema";

type ManifestImage = { file: string; mimeType: string; page: number; index: number };
type ManifestEntry = { index: number; recordedAt: string; title: string; pages: number[]; body: string; images: ManifestImage[] };
type Manifest = { sourceFile: string; sourceSha256: string; pages: number; entries: ManifestEntry[] };

function argument(name: string) { const index = process.argv.indexOf(name); return index >= 0 ? process.argv[index + 1] : undefined; }

async function upsertAsset(db: ReturnType<typeof drizzle>, storageKey: string, data: Buffer, mimeType: string) {
  const metadata = await sharp(data).metadata();
  const values = { storageKey, mimeType, byteSize: data.byteLength, width: metadata.width, height: metadata.height, sha256: createHash("sha256").update(data).digest("hex"), processingStatus: "ready" };
  return (await db.insert(mediaAssets).values(values).onConflictDoUpdate({ target: mediaAssets.storageKey, set: values }).returning({ id: mediaAssets.id }))[0];
}

async function main() {
  const manifestPath = argument("--manifest");
  if (!manifestPath) throw new Error("Usage: tsx scripts/import-apple-notes-batch.ts --manifest <manifest.json>");
  const manifest = JSON.parse(await readFile(path.resolve(manifestPath), "utf8")) as Manifest;
  const mediaRoot = path.resolve(process.env.MEDIA_ROOT ?? "data/media");
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool);
  let importedImages = 0;
  try {
    for (const entry of manifest.entries) {
      const recordedAt = new Date(`${entry.recordedAt}T12:00:00+08:00`);
      const importKey = `apple-notes-pdf:${manifest.sourceSha256}:entry-${entry.index}`;
      const imageMarkdown: string[] = [];
      for (const image of entry.images) {
        const data = await readFile(image.file);
        const extension = image.mimeType.split("/")[1] === "jpeg" ? "jpg" : image.mimeType.split("/")[1];
        const baseKey = `diary/apple-notes/${manifest.sourceSha256.slice(0, 16)}/entry-${String(entry.index).padStart(3, "0")}/page-${String(image.page).padStart(3, "0")}-image-${String(image.index).padStart(2, "0")}`;
        const originalKey = `${baseKey}.${extension}`;
        const thumbnailKey = `${baseKey}-thumb.webp`;
        const thumbnail = await sharp(data).resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
        for (const [key, file] of [[originalKey, data], [thumbnailKey, thumbnail]] as const) { const target = path.join(mediaRoot, key); await mkdir(path.dirname(target), { recursive: true }); await writeFile(target, file); }
        const originalAsset = await upsertAsset(db, originalKey, data, image.mimeType);
        const thumbnailAsset = await upsertAsset(db, thumbnailKey, thumbnail, "image/webp");
        const [existingPhoto] = await db.select({ id: photos.id }).from(photos).where(eq(photos.originalAssetId, originalAsset.id)).limit(1);
        const photo = { thumbnailAssetId: thumbnailAsset.id, title: `${entry.title} · 图片 ${imageMarkdown.length + 1}`, description: `Apple 手记 PDF 第 ${image.page} 页`, visibility: "private" as const, takenAt: recordedAt, metadata: { sourceType: "apple-notes-pdf", sourceFile: manifest.sourceFile, sourcePage: image.page, importKey } };
        if (existingPhoto) await db.update(photos).set(photo).where(eq(photos.id, existingPhoto.id)); else await db.insert(photos).values({ ...photo, originalAssetId: originalAsset.id });
        imageMarkdown.push(`![${entry.title} - 图片 ${imageMarkdown.length + 1}](/api/media/${originalAsset.id})`);
        importedImages++;
      }
      const body = [`<!-- ${importKey}:start -->`, "> 来源：Apple 手记 PDF 批量导入。文字与照片均仅自己可见。", "", ...imageMarkdown, imageMarkdown.length ? "" : "", entry.body, `<!-- ${importKey}:end -->`].join("\n\n");
      const [existing] = await db.select({ id: diaryEntries.id }).from(diaryEntries).where(and(eq(diaryEntries.title, entry.title), eq(diaryEntries.recordedAt, recordedAt))).limit(1);
      const values = { body, tags: ["Apple 手记导入", "PDF"], recordedAt, status: "draft" as const, visibility: "private" as const, aiScope: "none" as const, updatedAt: new Date() };
      if (existing) await db.update(diaryEntries).set(values).where(eq(diaryEntries.id, existing.id)); else await db.insert(diaryEntries).values({ title: entry.title, ...values });
    }
    console.log(JSON.stringify({ ok: true, entries: manifest.entries.length, images: importedImages, sourcePages: manifest.pages }));
  } finally { await pool.end(); }
}

main().catch((error) => { console.error(error); process.exit(1); });
