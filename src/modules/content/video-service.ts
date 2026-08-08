import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { deleteObject, putObject } from "@/lib/storage";
import { mediaAssets, videos } from "./schema";

export const videoUploadLimits = { maxBytes: 250 * 1024 * 1024 } as const;
const allowedTypes = new Set(["video/mp4", "video/webm", "video/quicktime"]);
export class VideoUploadError extends Error {}

export function validateVideoFile(file: File) {
  if (file.size === 0) throw new VideoUploadError("视频文件不能为空。");
  if (!allowedTypes.has(file.type)) throw new VideoUploadError(`${file.name} 不是支持的视频格式。`);
  if (file.size > videoUploadLimits.maxBytes) throw new VideoUploadError(`${file.name} 超过了 250 MB。`);
}

export async function persistVideo(file: File) {
  validateVideoFile(file);
  const source = Buffer.from(await file.arrayBuffer());
  const id = randomUUID();
  const extension = file.type === "video/webm" ? "webm" : file.type === "video/quicktime" ? "mov" : "mp4";
  const storageKey = `videos/${id}.${extension}`;
  try {
    await putObject(storageKey, source);
    return await db.transaction(async (transaction) => {
      const [asset] = await transaction.insert(mediaAssets).values({ storageKey, mimeType: file.type, byteSize: source.byteLength, sha256: createHash("sha256").update(source).digest("hex"), processingStatus: "ready" }).returning({ id: mediaAssets.id });
      const [video] = await transaction.insert(videos).values({ originalAssetId: asset.id, title: file.name.replace(/\.[^.]+$/, ""), visibility: "private" }).returning({ id: videos.id });
      return video;
    });
  } catch (error) {
    await deleteObject(storageKey);
    throw error;
  }
}
