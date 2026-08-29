import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { deleteObject, putObject } from "@/lib/storage";
import { generateVideoPoster } from "@/lib/video-poster";
import { mediaAssets, videoCollections, videos } from "./schema";

const allowedTypes = new Set(["video/mp4", "video/webm", "video/quicktime"]);
export class VideoUploadError extends Error {}

export function validateVideoFile(file: File) {
  if (file.size === 0) throw new VideoUploadError("视频文件不能为空。");
  if (!allowedTypes.has(file.type)) throw new VideoUploadError(`${file.name} 不是支持的视频格式。`);
}

export async function persistVideo(file: File, requestedCollectionId: string | null) {
  validateVideoFile(file);
  if (requestedCollectionId && !(await db.select({ id: videoCollections.id }).from(videoCollections).where(eq(videoCollections.id, requestedCollectionId)).limit(1)).length) {
    throw new VideoUploadError("所选视频集不存在，请刷新后重试。");
  }
  const source = Buffer.from(await file.arrayBuffer());
  const id = randomUUID();
  const extension = file.type === "video/webm" ? "webm" : file.type === "video/quicktime" ? "mov" : "mp4";
  const storageKey = `videos/${id}.${extension}`;
  const posterKey = `video-posters/${id}.jpg`;

  try {
    await putObject(storageKey, source);
    const poster = await generateVideoPoster(storageKey, posterKey);
    return await db.transaction(async (transaction) => {
      const [asset] = await transaction.insert(mediaAssets).values({
        storageKey,
        mimeType: file.type,
        byteSize: source.byteLength,
        sha256: createHash("sha256").update(source).digest("hex"),
        processingStatus: "ready",
      }).returning({ id: mediaAssets.id });
      const [posterAsset] = await transaction.insert(mediaAssets).values({
        storageKey: posterKey,
        mimeType: "image/jpeg",
        byteSize: poster.buffer.byteLength,
        width: poster.width,
        height: poster.height,
        sha256: createHash("sha256").update(poster.buffer).digest("hex"),
        processingStatus: "ready",
      }).returning({ id: mediaAssets.id });
      const [video] = await transaction.insert(videos).values({
        originalAssetId: asset.id,
        posterAssetId: posterAsset.id,
        collectionId: requestedCollectionId,
        title: file.name.replace(/\.[^.]+$/, ""),
        visibility: "private",
      }).returning({ id: videos.id });
      return video;
    });
  } catch (error) {
    await Promise.allSettled([deleteObject(storageKey), deleteObject(posterKey)]);
    throw error;
  }
}

export async function replaceVideoPoster(videoId: string, atSeconds: number) {
  const [video] = await db.select({ originalAssetId: videos.originalAssetId, posterAssetId: videos.posterAssetId }).from(videos).where(eq(videos.id, videoId)).limit(1);
  if (!video) throw new VideoUploadError("视频不存在。");
  const [sourceAsset] = await db.select({ storageKey: mediaAssets.storageKey }).from(mediaAssets).where(eq(mediaAssets.id, video.originalAssetId)).limit(1);
  if (!sourceAsset) throw new VideoUploadError("找不到视频源文件。");
  const [oldPoster] = video.posterAssetId
    ? await db.select({ storageKey: mediaAssets.storageKey }).from(mediaAssets).where(eq(mediaAssets.id, video.posterAssetId)).limit(1)
    : [];
  const posterKey = `video-posters/${videoId}-${randomUUID()}.jpg`;

  try {
    const poster = await generateVideoPoster(sourceAsset.storageKey, posterKey, atSeconds);
    await db.transaction(async (transaction) => {
      const [posterAsset] = await transaction.insert(mediaAssets).values({
        storageKey: posterKey,
        mimeType: "image/jpeg",
        byteSize: poster.buffer.byteLength,
        width: poster.width,
        height: poster.height,
        sha256: createHash("sha256").update(poster.buffer).digest("hex"),
        processingStatus: "ready",
      }).returning({ id: mediaAssets.id });
      await transaction.update(videos).set({ posterAssetId: posterAsset.id, updatedAt: new Date() }).where(eq(videos.id, videoId));
      if (video.posterAssetId) await transaction.delete(mediaAssets).where(eq(mediaAssets.id, video.posterAssetId));
    });
    if (oldPoster) await deleteObject(oldPoster.storageKey);
    return { width: poster.width, height: poster.height };
  } catch (error) {
    await deleteObject(posterKey);
    throw error;
  }
}
