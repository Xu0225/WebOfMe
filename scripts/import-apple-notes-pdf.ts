import "dotenv/config";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import sharp from "sharp";
import { diaryEntries, mediaAssets, photos } from "../src/modules/content/schema";

const IMPORT_MARKER = "apple-notes-pdf-import:my-past:2000-02-16";
const title = "我的过去";
const recordedAt = new Date("2000-02-16T12:00:00+08:00");

function argument(name: string) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function upsertAsset(db: ReturnType<typeof drizzle>, storageKey: string, data: Buffer, mimeType: string) {
  const metadata = await sharp(data).metadata();
  const values = {
    storageKey,
    mimeType,
    byteSize: data.byteLength,
    width: metadata.width,
    height: metadata.height,
    sha256: createHash("sha256").update(data).digest("hex"),
    processingStatus: "ready",
  };
  const [asset] = await db.insert(mediaAssets).values(values)
    .onConflictDoUpdate({ target: mediaAssets.storageKey, set: values })
    .returning({ id: mediaAssets.id });
  return asset;
}

async function main() {
  const textPath = argument("--text");
  const imagePath = argument("--image");
  if (!textPath || !imagePath) throw new Error("Usage: tsx scripts/import-apple-notes-pdf.ts --text <text-file> --image <image-file>");

  const sourceText = (await readFile(path.resolve(textPath), "utf8")).trim();
  if (!sourceText) throw new Error("Extracted diary text is empty");
  const original = await readFile(path.resolve(imagePath));
  const thumbnail = await sharp(original).resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
  const mediaRoot = path.resolve(process.env.MEDIA_ROOT ?? "data/media");
  const originalKey = "diary/apple-notes-2000-02-16-my-past/image-01.png";
  const thumbnailKey = "diary/apple-notes-2000-02-16-my-past/image-01-thumb.webp";
  for (const [key, data] of [[originalKey, original], [thumbnailKey, thumbnail]] as const) {
    const target = path.join(mediaRoot, key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, data);
  }

  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool);
  try {
    const originalAsset = await upsertAsset(db, originalKey, original, "image/png");
    const thumbnailAsset = await upsertAsset(db, thumbnailKey, thumbnail, "image/webp");
    const [existingPhoto] = await db.select({ id: photos.id }).from(photos).where(eq(photos.originalAssetId, originalAsset.id)).limit(1);
    const photo = {
      thumbnailAssetId: thumbnailAsset.id,
      title: "手记中的夜景照片",
      description: "来自《我的过去》Apple 手记 PDF 的第 1 页。",
      visibility: "private" as const,
      takenAt: recordedAt,
      metadata: { sourceType: "apple-notes-pdf", sourceFile: "手记.pdf", sourcePage: 1, importKey: IMPORT_MARKER },
    };
    if (existingPhoto) await db.update(photos).set(photo).where(eq(photos.id, existingPhoto.id));
    else await db.insert(photos).values({ ...photo, originalAssetId: originalAsset.id });

    const body = [
      `<!-- ${IMPORT_MARKER}:start -->`,
      "> 来源：Apple 手记 PDF 导入。原始日期、文字与照片已保留；仅自己可见。",
      "",
      `![手记中的夜景照片](/api/media/${originalAsset.id})`,
      "",
      sourceText,
      `<!-- ${IMPORT_MARKER}:end -->`,
    ].join("\n");
    const [existingDiary] = await db.select({ id: diaryEntries.id }).from(diaryEntries).where(eq(diaryEntries.title, title)).limit(1);
    const values = {
      body,
      tags: ["Apple 手记导入", "PDF"],
      recordedAt,
      status: "draft" as const,
      visibility: "private" as const,
      aiScope: "none" as const,
      updatedAt: new Date(),
    };
    const diary = existingDiary
      ? (await db.update(diaryEntries).set(values).where(eq(diaryEntries.id, existingDiary.id)).returning({ id: diaryEntries.id }))[0]
      : (await db.insert(diaryEntries).values({ title, ...values }).returning({ id: diaryEntries.id }))[0];
    console.log(JSON.stringify({ ok: true, diaryId: diary.id, originalAssetId: originalAsset.id, imageUrl: `/api/media/${originalAsset.id}` }));
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
