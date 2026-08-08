import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import sharp, { type Metadata } from "sharp";
import { db } from "@/lib/db";
import { deleteObject, putObject } from "@/lib/storage";
import { albums, mediaAssets, photos } from "./schema";

export const mediaUploadLimits = { maxBytes: 15 * 1024 * 1024, maxBatchBytes: 60 * 1024 * 1024, maxBatchFiles: 12 } as const;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
export class PhotoUploadError extends Error {}

export function validatePhotoFile(file: File) {
  if (file.size === 0) throw new PhotoUploadError("照片文件不能为空。");
  if (!allowedTypes.has(file.type)) throw new PhotoUploadError(`${file.name} 不是支持的图片格式。`);
  if (file.size > mediaUploadLimits.maxBytes) throw new PhotoUploadError(`${file.name} 超过了 15 MB。`);
}

export async function persistPhoto(file: File, requestedAlbumId: string | null) {
  validatePhotoFile(file);
  let albumId: string | null = null;
  if (requestedAlbumId) {
    const [album] = await db.select({ id: albums.id }).from(albums).where(eq(albums.id, requestedAlbumId)).limit(1);
    if (!album) throw new PhotoUploadError("所选相册不存在，请刷新后重试。");
    albumId = album.id;
  }
  const source = Buffer.from(await file.arrayBuffer());
  let metadata: Metadata;
  try { metadata = await sharp(source, { failOn: "error" }).metadata(); } catch { throw new PhotoUploadError(`${file.name} 不是有效或完整的图片。`); }
  if (!metadata.width || !metadata.height) throw new PhotoUploadError(`无法读取 ${file.name} 的尺寸。`);

  const id = randomUUID();
  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const originalKey = `original/${id}.${extension}`;
  const thumbnailKey = `thumbnail/${id}.webp`;
  const thumbnail = await sharp(source).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
  const thumbnailMetadata = await sharp(thumbnail).metadata();
  const writtenKeys: string[] = [];
  try {
    await putObject(originalKey, source); writtenKeys.push(originalKey);
    await putObject(thumbnailKey, thumbnail); writtenKeys.push(thumbnailKey);
    const photo = await db.transaction(async (transaction) => {
      const [originalAsset] = await transaction.insert(mediaAssets).values({ storageKey: originalKey, mimeType: file.type, byteSize: source.byteLength, width: metadata.width, height: metadata.height, sha256: createHash("sha256").update(source).digest("hex"), processingStatus: "ready" }).returning({ id: mediaAssets.id });
      const [thumbnailAsset] = await transaction.insert(mediaAssets).values({ storageKey: thumbnailKey, mimeType: "image/webp", byteSize: thumbnail.byteLength, width: thumbnailMetadata.width, height: thumbnailMetadata.height, processingStatus: "ready" }).returning({ id: mediaAssets.id });
      const [created] = await transaction.insert(photos).values({ originalAssetId: originalAsset.id, thumbnailAssetId: thumbnailAsset.id, albumId, title: file.name.replace(/\.[^.]+$/, ""), visibility: "private", metadata: { originalWidth: metadata.width, originalHeight: metadata.height, format: metadata.format, exifPolicy: "original-preserved-thumbnail-stripped" } }).returning({ id: photos.id, thumbnailAssetId: photos.thumbnailAssetId });
      return created;
    });
    return photo;
  } catch (error) {
    await Promise.allSettled(writtenKeys.map((key) => deleteObject(key)));
    throw error;
  }
}
