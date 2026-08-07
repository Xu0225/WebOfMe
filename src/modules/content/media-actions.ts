"use server";

import { and, eq, isNull, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { deleteObject } from "@/lib/storage";
import { albums, mediaAssets, photos } from "./schema";
import { mediaUploadLimits, persistPhoto, validatePhotoFile } from "./media-service";

const photoInput = z.object({
  title: z.string().trim().max(160),
  description: z.string().trim().max(2000),
  visibility: z.enum(["private", "public"]),
  takenAt: z.string().trim().max(40),
  albumId: z.union([z.literal(""), z.string().uuid()]),
});
const albumInput = z.object({ title: z.string().trim().min(1).max(160), description: z.string().trim().max(2000), visibility: z.enum(["private", "public"]) });
const albumUpdateInput = albumInput.extend({ coverPhotoId: z.union([z.literal(""), z.string().uuid()]) });

function formValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function uploadPhotos(formData: FormData) {
  await verifySession();
  const files = formData.getAll("files").filter((item): item is File => item instanceof File && item.size > 0);
  const albumIdValue = formValue(formData, "albumId");
  const albumId = albumIdValue && z.string().uuid().safeParse(albumIdValue).success ? albumIdValue : null;
  if (!files.length) throw new Error("请选择至少一张照片。");
  if (files.length > mediaUploadLimits.maxBatchFiles) throw new Error(`一次最多上传 ${mediaUploadLimits.maxBatchFiles} 张照片。`);
  if (files.reduce((total, file) => total + file.size, 0) > mediaUploadLimits.maxBatchBytes) throw new Error("单次上传总大小不能超过 60 MB。");
  files.forEach(validatePhotoFile);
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
  const [current] = await db.select({ albumId: photos.albumId, thumbnailAssetId: photos.thumbnailAssetId }).from(photos).where(eq(photos.id, id)).limit(1);
  if (current?.albumId && current.albumId !== (input.data.albumId || null) && current.thumbnailAssetId) await db.update(albums).set({ coverAssetId: null, updatedAt: new Date() }).where(and(eq(albums.id, current.albumId), eq(albums.coverAssetId, current.thumbnailAssetId)));
  await db.update(photos).set({ title: input.data.title || null, description: input.data.description || null, visibility: input.data.visibility, takenAt, albumId: input.data.albumId || null }).where(eq(photos.id, id));
  revalidatePath("/owner/gallery");
  revalidatePath(`/owner/gallery/${id}`);
  revalidatePath("/gallery");
}

export async function deletePhoto(id: string) {
  await verifySession();
  const [photo] = await db.select({ albumId: photos.albumId, originalAssetId: photos.originalAssetId, thumbnailAssetId: photos.thumbnailAssetId, originalKey: mediaAssets.storageKey }).from(photos).innerJoin(mediaAssets, eq(mediaAssets.id, photos.originalAssetId)).where(eq(photos.id, id)).limit(1);
  if (!photo) redirect("/owner/gallery");
  const assetIds = [photo.originalAssetId, photo.thumbnailAssetId].filter((value): value is string => Boolean(value));
  const assets = await db.select({ id: mediaAssets.id, storageKey: mediaAssets.storageKey }).from(mediaAssets).where(or(...assetIds.map((assetId) => eq(mediaAssets.id, assetId))));
  await db.transaction(async (transaction) => {
    if (photo.albumId && photo.thumbnailAssetId) await transaction.update(albums).set({ coverAssetId: null, updatedAt: new Date() }).where(and(eq(albums.id, photo.albumId), eq(albums.coverAssetId, photo.thumbnailAssetId)));
    await transaction.delete(photos).where(eq(photos.id, id));
    for (const asset of assets) await transaction.delete(mediaAssets).where(eq(mediaAssets.id, asset.id));
  });
  await Promise.allSettled(assets.map((asset) => deleteObject(asset.storageKey)));
  revalidatePath("/owner/gallery");
  revalidatePath("/gallery");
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
  const input = albumUpdateInput.safeParse({ title: formValue(formData, "title"), description: formValue(formData, "description"), visibility: formValue(formData, "visibility"), coverPhotoId: formValue(formData, "coverPhotoId") });
  if (!input.success) throw new Error("请检查相册名称、描述和可见性。");
  let coverAssetId: string | null = null;
  if (input.data.coverPhotoId) {
    const [cover] = await db.select({ thumbnailAssetId: photos.thumbnailAssetId, albumId: photos.albumId }).from(photos).where(eq(photos.id, input.data.coverPhotoId)).limit(1);
    if (!cover?.thumbnailAssetId || cover.albumId !== id) throw new Error("封面照片不存在或不属于当前相册。");
    coverAssetId = cover.thumbnailAssetId;
  }
  await db.update(albums).set({ title: input.data.title, description: input.data.description || null, visibility: input.data.visibility, coverAssetId, updatedAt: new Date() }).where(eq(albums.id, id));
  revalidatePath("/owner/gallery"); revalidatePath(`/owner/gallery/albums/${id}`); revalidatePath("/gallery"); revalidatePath(`/gallery/${id}`);
}

export async function deleteAlbum(id: string) {
  await verifySession();
  await db.delete(albums).where(eq(albums.id, id));
  revalidatePath("/owner/gallery");
  revalidatePath("/gallery");
  redirect("/owner/gallery");
}
