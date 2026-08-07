"use server";

import { eq, isNull, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { deleteObject, putObject } from "@/lib/storage";
import { albums, mediaAssets, photos } from "./schema";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxBytes = 15 * 1024 * 1024;
const maxBatchBytes = 60 * 1024 * 1024;
const maxBatchFiles = 12;
const photoInput = z.object({
  title: z.string().trim().max(160),
  description: z.string().trim().max(2000),
  visibility: z.enum(["private", "public"]),
  takenAt: z.string().trim().max(40),
  albumId: z.union([z.literal(""), z.string().uuid()]),
});
const albumInput = z.object({ title: z.string().trim().min(1).max(160), description: z.string().trim().max(2000), visibility: z.enum(["private", "public"]) });

function formValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function validateFile(file: File) {
  if (file.size === 0) throw new Error("照片文件不能为空。");
  if (!allowedTypes.has(file.type)) throw new Error(`${file.name} 不是支持的图片格式。`);
  if (file.size > maxBytes) throw new Error(`${file.name} 超过了 15 MB。`);
}

async function persistPhoto(file: File, albumId: string | null) {
  validateFile(file);
  const source = Buffer.from(await file.arrayBuffer());
  const metadata = await sharp(source, { failOn: "error" }).metadata();
  if (!metadata.width || !metadata.height) throw new Error(`无法读取 ${file.name} 的尺寸。`);

  const id = randomUUID();
  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const originalKey = `original/${id}.${extension}`;
  const thumbnailKey = `thumbnail/${id}.webp`;
  const thumbnail = await sharp(source).resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();

  await putObject(originalKey, source);
  await putObject(thumbnailKey, thumbnail);
  const [originalAsset] = await db.insert(mediaAssets).values({ storageKey: originalKey, mimeType: file.type, byteSize: source.byteLength, width: metadata.width, height: metadata.height, sha256: createHash("sha256").update(source).digest("hex"), processingStatus: "ready" }).returning({ id: mediaAssets.id });
  const [thumbnailAsset] = await db.insert(mediaAssets).values({ storageKey: thumbnailKey, mimeType: "image/webp", byteSize: thumbnail.byteLength, width: metadata.width, height: metadata.height, processingStatus: "ready" }).returning({ id: mediaAssets.id });
  await db.insert(photos).values({ originalAssetId: originalAsset.id, thumbnailAssetId: thumbnailAsset.id, albumId, title: file.name.replace(/\.[^.]+$/, ""), visibility: "private" });
}

export async function uploadPhotos(formData: FormData) {
  await verifySession();
  const files = formData.getAll("files").filter((item): item is File => item instanceof File && item.size > 0);
  const albumIdValue = formValue(formData, "albumId");
  const albumId = albumIdValue && z.string().uuid().safeParse(albumIdValue).success ? albumIdValue : null;
  if (!files.length) throw new Error("请选择至少一张照片。");
  if (files.length > maxBatchFiles) throw new Error(`一次最多上传 ${maxBatchFiles} 张照片。`);
  if (files.reduce((total, file) => total + file.size, 0) > maxBatchBytes) throw new Error("单次上传总大小不能超过 60 MB。");
  files.forEach(validateFile);
  for (const file of files) await persistPhoto(file, albumId);
  revalidatePath("/owner/gallery");
  redirect("/owner/gallery");
}

export async function updatePhoto(id: string, formData: FormData) {
  await verifySession();
  const input = photoInput.safeParse({ title: formValue(formData, "title"), description: formValue(formData, "description"), visibility: formValue(formData, "visibility"), takenAt: formValue(formData, "takenAt"), albumId: formValue(formData, "albumId") });
  if (!input.success) throw new Error("请检查照片信息。");
  const takenAt = input.data.takenAt ? new Date(input.data.takenAt) : null;
  if (takenAt && Number.isNaN(takenAt.getTime())) throw new Error("拍摄时间格式无效。");
  await db.update(photos).set({ title: input.data.title || null, description: input.data.description || null, visibility: input.data.visibility, takenAt, albumId: input.data.albumId || null }).where(eq(photos.id, id));
  revalidatePath("/owner/gallery");
  revalidatePath(`/owner/gallery/${id}`);
}

export async function deletePhoto(id: string) {
  await verifySession();
  const [photo] = await db.select({ originalAssetId: photos.originalAssetId, thumbnailAssetId: photos.thumbnailAssetId, originalKey: mediaAssets.storageKey }).from(photos).innerJoin(mediaAssets, eq(mediaAssets.id, photos.originalAssetId)).where(eq(photos.id, id)).limit(1);
  if (!photo) redirect("/owner/gallery");
  const assetIds = [photo.originalAssetId, photo.thumbnailAssetId].filter((value): value is string => Boolean(value));
  const assets = await db.select({ id: mediaAssets.id, storageKey: mediaAssets.storageKey }).from(mediaAssets).where(or(...assetIds.map((assetId) => eq(mediaAssets.id, assetId))));
  await db.transaction(async (transaction) => {
    await transaction.delete(photos).where(eq(photos.id, id));
    for (const asset of assets) await transaction.delete(mediaAssets).where(eq(mediaAssets.id, asset.id));
  });
  await Promise.allSettled(assets.map((asset) => deleteObject(asset.storageKey)));
  revalidatePath("/owner/gallery");
  redirect("/owner/gallery");
}

export async function getPhotos() {
  await verifySession();
  return db.select({ id: photos.id, title: photos.title, description: photos.description, visibility: photos.visibility, thumbnailAssetId: photos.thumbnailAssetId, takenAt: photos.takenAt, createdAt: photos.createdAt }).from(photos).where(isNull(photos.albumId)).orderBy(photos.createdAt);
}

export async function getPhoto(id: string) {
  await verifySession();
  const rows = await db.select().from(photos).where(eq(photos.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function getAlbums() {
  await verifySession();
  return db.select().from(albums).orderBy(albums.createdAt);
}

export async function getAlbum(id: string) {
  await verifySession();
  const rows = await db.select().from(albums).where(eq(albums.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function getAlbumPhotos(albumId: string) {
  await verifySession();
  return db.select({ id: photos.id, title: photos.title, visibility: photos.visibility, thumbnailAssetId: photos.thumbnailAssetId, takenAt: photos.takenAt, createdAt: photos.createdAt }).from(photos).where(eq(photos.albumId, albumId)).orderBy(photos.createdAt);
}

export async function createAlbum(formData: FormData) {
  await verifySession();
  const input = albumInput.safeParse({ title: formValue(formData, "title"), description: formValue(formData, "description"), visibility: formValue(formData, "visibility") });
  if (!input.success) throw new Error("请检查相册名称、描述和可见性。");
  const [album] = await db.insert(albums).values({ ...input.data, description: input.data.description || null }).returning({ id: albums.id });
  revalidatePath("/owner/gallery");
  redirect(`/owner/gallery/albums/${album.id}`);
}

export async function updateAlbum(id: string, formData: FormData) {
  await verifySession();
  const input = albumInput.safeParse({ title: formValue(formData, "title"), description: formValue(formData, "description"), visibility: formValue(formData, "visibility") });
  if (!input.success) throw new Error("请检查相册名称、描述和可见性。");
  await db.update(albums).set({ ...input.data, description: input.data.description || null, updatedAt: new Date() }).where(eq(albums.id, id));
  revalidatePath("/owner/gallery"); revalidatePath(`/owner/gallery/albums/${id}`);
}

export async function deleteAlbum(id: string) {
  await verifySession();
  await db.delete(albums).where(eq(albums.id, id));
  revalidatePath("/owner/gallery");
  redirect("/owner/gallery");
}
