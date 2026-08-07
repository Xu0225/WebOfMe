"use server";

import { and, desc, eq, inArray, isNull, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { deleteObject } from "@/lib/storage";
import { albums, mediaAssets, photos, profiles, projects } from "./schema";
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
  await db.transaction(async (transaction) => {
    await transaction.update(photos).set({ title: input.data.title || null, description: input.data.description || null, visibility: input.data.visibility, takenAt, albumId: input.data.albumId || null }).where(eq(photos.id, id));
    if (input.data.visibility !== "public" && current?.thumbnailAssetId) {
      await transaction.update(profiles).set({ avatarAssetId: null, updatedAt: new Date() }).where(eq(profiles.avatarAssetId, current.thumbnailAssetId));
      await transaction.update(projects).set({ coverAssetId: null, updatedAt: new Date() }).where(eq(projects.coverAssetId, current.thumbnailAssetId));
    }
  });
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
    if (photo.thumbnailAssetId) await transaction.update(projects).set({ coverAssetId: null, updatedAt: new Date() }).where(eq(projects.coverAssetId, photo.thumbnailAssetId));
    if (photo.thumbnailAssetId) await transaction.update(profiles).set({ avatarAssetId: null, updatedAt: new Date() }).where(eq(profiles.avatarAssetId, photo.thumbnailAssetId));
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
  return db.select({ id: photos.id, title: photos.title, description: photos.description, visibility: photos.visibility, thumbnailAssetId: photos.thumbnailAssetId, takenAt: photos.takenAt, createdAt: photos.createdAt }).from(photos).where(isNull(photos.albumId)).orderBy(photos.sortOrder, desc(photos.createdAt));
}

export async function getProjectCoverOptions() {
  await verifySession();
  return db.select({ id: photos.id, title: photos.title, thumbnailAssetId: photos.thumbnailAssetId }).from(photos).orderBy(desc(photos.createdAt));
}

export async function getProfileAvatarOptions() {
  await verifySession();
  return db.select({ id: photos.id, title: photos.title, thumbnailAssetId: photos.thumbnailAssetId }).from(photos).where(eq(photos.visibility, "public")).orderBy(desc(photos.createdAt));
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
  return db.select({ id: photos.id, title: photos.title, visibility: photos.visibility, thumbnailAssetId: photos.thumbnailAssetId, takenAt: photos.takenAt, createdAt: photos.createdAt, sortOrder: photos.sortOrder }).from(photos).where(eq(photos.albumId, albumId)).orderBy(photos.sortOrder, desc(photos.createdAt));
}

export async function bulkUpdatePhotos(formData: FormData) {
  await verifySession();
  const ids = [...new Set(formData.getAll("photoIds").filter((value): value is string => typeof value === "string" && z.string().uuid().safeParse(value).success))].slice(0, 100);
  if (!ids.length) throw new Error("请至少选择一张照片。");
  const operation = z.enum(["private", "public", "move"]).safeParse(formValue(formData, "operation"));
  if (!operation.success) throw new Error("批量操作无效。");
  if (operation.data === "move") {
    const targetValue = formValue(formData, "targetAlbumId");
    const targetAlbumId = targetValue && z.string().uuid().safeParse(targetValue).success ? targetValue : null;
    if (targetAlbumId && !(await db.select({ id: albums.id }).from(albums).where(eq(albums.id, targetAlbumId)).limit(1)).length) throw new Error("目标相册不存在。");
    const selected = await db.select({ albumId: photos.albumId, thumbnailAssetId: photos.thumbnailAssetId }).from(photos).where(inArray(photos.id, ids));
    await db.transaction(async (transaction) => {
      for (const photo of selected) if (photo.albumId && photo.thumbnailAssetId) await transaction.update(albums).set({ coverAssetId: null, updatedAt: new Date() }).where(and(eq(albums.id, photo.albumId), eq(albums.coverAssetId, photo.thumbnailAssetId)));
      await transaction.update(photos).set({ albumId: targetAlbumId }).where(inArray(photos.id, ids));
    });
  } else if (operation.data === "private") {
    const selected = await db.select({ thumbnailAssetId: photos.thumbnailAssetId }).from(photos).where(inArray(photos.id, ids));
    const thumbnailIds = selected.map((photo) => photo.thumbnailAssetId).filter((id): id is string => Boolean(id));
    await db.transaction(async (transaction) => {
      await transaction.update(photos).set({ visibility: "private" }).where(inArray(photos.id, ids));
      if (thumbnailIds.length) {
        await transaction.update(profiles).set({ avatarAssetId: null, updatedAt: new Date() }).where(inArray(profiles.avatarAssetId, thumbnailIds));
        await transaction.update(projects).set({ coverAssetId: null, updatedAt: new Date() }).where(inArray(projects.coverAssetId, thumbnailIds));
      }
    });
  } else await db.update(photos).set({ visibility: "public" }).where(inArray(photos.id, ids));
  revalidatePath("/owner/gallery"); revalidatePath("/gallery");
}

export async function savePhotoOrder(albumId: string, formData: FormData) {
  await verifySession();
  if (!z.string().uuid().safeParse(albumId).success) throw new Error("相册标识无效。");
  const ids = formData.getAll("photoOrder").filter((value): value is string => typeof value === "string" && z.string().uuid().safeParse(value).success);
  if (!ids.length) throw new Error("相册中没有可排序的照片。");
  const owned = await db.select({ id: photos.id }).from(photos).where(and(eq(photos.albumId, albumId), inArray(photos.id, ids)));
  const ownedIds = new Set(owned.map((photo) => photo.id));
  await db.transaction(async (transaction) => { for (const id of ids) if (ownedIds.has(id)) { const value = Number(formValue(formData, `sortOrder:${id}`)); await transaction.update(photos).set({ sortOrder: Number.isInteger(value) ? Math.max(0, Math.min(9999, value)) : 0 }).where(eq(photos.id, id)); } });
  revalidatePath(`/owner/gallery/albums/${albumId}`); revalidatePath(`/gallery/${albumId}`); revalidatePath("/gallery");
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
