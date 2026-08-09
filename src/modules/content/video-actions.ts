"use server";

import { desc, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { deleteObject } from "@/lib/storage";
import { mediaAssets, videoCollections, videos } from "./schema";
import { normalizeVideoQuery, videoMatchesQuery, type VideoSearchScope } from "./video-filter";

function value(formData: FormData, key: string) { const item = formData.get(key); return typeof item === "string" ? item : ""; }
const input = z.object({ title: z.string().trim().min(1).max(160), description: z.string().trim().max(2000), tags: z.string().trim().max(1000), takenAt: z.string().trim().max(40), collectionId: z.union([z.literal(""), z.string().uuid()]) });
const collectionInput = z.object({ title: z.string().trim().min(1).max(160), description: z.string().trim().max(2000) });

export async function getVideos() { await verifySession(); return db.select().from(videos).orderBy(desc(videos.takenAt), desc(videos.createdAt)); }
export async function getVideo(id: string) { await verifySession(); return (await db.select().from(videos).where(eq(videos.id, id)).limit(1))[0] ?? null; }
export async function getVideoPlayback(
  id: string,
  context?: { query?: string; scope?: VideoSearchScope },
) {
  await verifySession();
  const video = (await db.select().from(videos).where(eq(videos.id, id)).limit(1))[0] ?? null;
  if (!video) return null;
  const query = normalizeVideoQuery(context?.query);
  const scope: VideoSearchScope = query && context?.scope === "library" ? "library" : "collection";
  const candidates = scope === "library"
    ? await db.select().from(videos).orderBy(desc(videos.takenAt), desc(videos.createdAt))
    : video.collectionId
      ? await db.select().from(videos).where(eq(videos.collectionId, video.collectionId)).orderBy(desc(videos.takenAt), desc(videos.createdAt))
      : await db.select().from(videos).where(isNull(videos.collectionId)).orderBy(desc(videos.takenAt), desc(videos.createdAt));
  const sequence = query ? candidates.filter((item) => videoMatchesQuery(item, query)) : candidates;
  const index = sequence.findIndex((item) => item.id === video.id);
  const item = (position: number) => {
    const target = sequence[position];
    return target ? { id: target.id, title: target.title } : null;
  };
  const fallbackPath = scope === "library"
    ? "/owner/videos"
    : video.collectionId ? `/owner/videos/collections/${video.collectionId}` : "/owner/videos";
  const navigationQuery = query ? { q: query, scope } : null;
  return {
    video,
    previous: index > 0 ? item(index - 1) : null,
    next: index >= 0 ? item(index + 1) : null,
    fallbackPath,
    fallback: query ? `${fallbackPath}?${new URLSearchParams({ q: query }).toString()}` : fallbackPath,
    navigationQuery,
  };
}
export async function getVideoCollections() { await verifySession(); return db.select().from(videoCollections).orderBy(videoCollections.createdAt); }
export async function getCollectionVideos(id: string) { await verifySession(); return db.select().from(videos).where(eq(videos.collectionId, id)).orderBy(desc(videos.takenAt), desc(videos.createdAt)); }
export async function getVideoCollection(id: string) { await verifySession(); return (await db.select().from(videoCollections).where(eq(videoCollections.id, id)).limit(1))[0] ?? null; }
export async function getUncategorizedVideos() { await verifySession(); return db.select().from(videos).where(isNull(videos.collectionId)).orderBy(desc(videos.takenAt), desc(videos.createdAt)); }

export async function updateVideo(id: string, formData: FormData) {
  await verifySession();
  const parsed = input.safeParse({ title: value(formData, "title"), description: value(formData, "description"), tags: value(formData, "tags"), takenAt: value(formData, "takenAt"), collectionId: value(formData, "collectionId") });
  if (!parsed.success) throw new Error("请检查视频信息。");
  const takenAt = parsed.data.takenAt ? new Date(parsed.data.takenAt) : null;
  if (takenAt && Number.isNaN(takenAt.getTime())) throw new Error("拍摄时间格式无效。");
  const tags = [...new Set(parsed.data.tags.split(/[，,]/).map((tag) => tag.trim()).filter(Boolean))].slice(0, 20);
  await db.update(videos).set({ title: parsed.data.title, description: parsed.data.description || null, tags, takenAt, collectionId: parsed.data.collectionId || null, updatedAt: new Date() }).where(eq(videos.id, id));
  revalidatePath("/owner/videos"); revalidatePath(`/owner/videos/${id}`); revalidatePath(`/owner/videos/${id}/edit`);
  if (parsed.data.collectionId) { revalidatePath(`/owner/videos/collections/${parsed.data.collectionId}`); redirect(`/owner/videos/collections/${parsed.data.collectionId}`); }
  redirect("/owner/videos");
}

export async function createVideoCollection(formData: FormData) { await verifySession(); const parsed = collectionInput.safeParse({ title: value(formData, "title"), description: value(formData, "description") }); if (!parsed.success) throw new Error("请填写分类名称。"); const [item] = await db.insert(videoCollections).values({ title: parsed.data.title, description: parsed.data.description || null }).returning({ id: videoCollections.id }); revalidatePath("/owner/videos"); redirect(`/owner/videos/collections/${item.id}`); }
export async function updateVideoCollection(id: string, formData: FormData) { await verifySession(); const parsed = collectionInput.safeParse({ title: value(formData, "title"), description: value(formData, "description") }); if (!parsed.success) throw new Error("请检查分类信息。"); await db.update(videoCollections).set({ title: parsed.data.title, description: parsed.data.description || null, updatedAt: new Date() }).where(eq(videoCollections.id, id)); revalidatePath("/owner/videos"); revalidatePath(`/owner/videos/collections/${id}`); }
export async function deleteVideoCollection(id: string) { await verifySession(); await db.delete(videoCollections).where(eq(videoCollections.id, id)); revalidatePath("/owner/videos"); redirect("/owner/videos"); }

export async function deleteVideo(id: string) {
  await verifySession();
  const [video] = await db.select({ originalAssetId: videos.originalAssetId, posterAssetId: videos.posterAssetId }).from(videos).where(eq(videos.id, id)).limit(1);
  const assetIds = video ? [video.originalAssetId, video.posterAssetId].filter((value): value is string => Boolean(value)) : [];
  const assets = assetIds.length ? await db.select({ id: mediaAssets.id, key: mediaAssets.storageKey }).from(mediaAssets).where(inArray(mediaAssets.id, assetIds)) : [];
  const item = assets[0];
  if (!item) redirect("/owner/videos");
  await db.transaction(async (transaction) => { await transaction.delete(videos).where(eq(videos.id, id)); await transaction.delete(mediaAssets).where(inArray(mediaAssets.id, assetIds)); });
  await Promise.allSettled(assets.map((asset) => deleteObject(asset.key)));
  revalidatePath("/owner/videos");
  redirect("/owner/videos");
}
