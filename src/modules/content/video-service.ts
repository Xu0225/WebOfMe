import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { deleteObject, putObject } from "@/lib/storage";
import { generateVideoPoster } from "@/lib/video-poster";
import { mediaAssets, videoCollections, videos } from "./schema";

export const videoUploadLimits = { maxBytes: 250 * 1024 * 1024 } as const;
const allowedTypes = new Set(["video/mp4", "video/webm", "video/quicktime"]);
export class VideoUploadError extends Error {}

export function validateVideoFile(file: File) {
  if (file.size === 0) throw new VideoUploadError("视频文件不能为空。");
  if (!allowedTypes.has(file.type)) throw new VideoUploadError(`${file.name} 不是支持的视频格式。`);
  if (file.size > videoUploadLimits.maxBytes) throw new VideoUploadError(`${file.name} 超过了 250 MB。`);
}

export async function persistVideo(file: File, requestedCollectionId: string | null) {
  validateVideoFile(file);
  if (requestedCollectionId && !(await db.select({ id: videoCollections.id }).from(videoCollections).where(eq(videoCollections.id, requestedCollectionId)).limit(1)).length) throw new VideoUploadError("所选视频分类不存在，请刷新后重试。");
  const source = Buffer.from(await file.arrayBuffer());
  const id = randomUUID();
  const extension = file.type === "video/webm" ? "webm" : file.type === "video/quicktime" ? "mov" : "mp4";
  const storageKey = `videos/${id}.${extension}`;
  const posterKey = `video-posters/${id}.jpg`;
  try {
    await putObject(storageKey, source);
    const poster = await generateVideoPoster(storageKey, posterKey);
    return await db.transaction(async (transaction) => {
      const [asset] = await transaction.insert(mediaAssets).values({ storageKey, mimeType: file.type, byteSize: source.byteLength, sha256: createHash("sha256").update(source).digest("hex"), processingStatus: "ready" }).returning({ id: mediaAssets.id });
      const [posterAsset] = await transaction.insert(mediaAssets).values({ storageKey: posterKey, mimeType: "image/jpeg", byteSize: poster.buffer.byteLength, width: poster.width, height: poster.height, sha256: createHash("sha256").update(poster.buffer).digest("hex"), processingStatus: "ready" }).returning({ id: mediaAssets.id });
      const [video] = await transaction.insert(videos).values({ originalAssetId: asset.id, posterAssetId: posterAsset.id, collectionId: requestedCollectionId, title: file.name.replace(/\.[^.]+$/, ""), visibility: "private" }).returning({ id: videos.id });
      return video;
    });
  } catch (error) {
    await Promise.allSettled([deleteObject(storageKey), deleteObject(posterKey)]);
    throw error;
  }
}
