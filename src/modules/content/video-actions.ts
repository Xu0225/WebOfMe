"use server";

import { desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { deleteObject } from "@/lib/storage";
import { mediaAssets, videos } from "./schema";

function value(formData: FormData, key: string) { const item = formData.get(key); return typeof item === "string" ? item : ""; }
const input = z.object({ title: z.string().trim().min(1).max(160), description: z.string().trim().max(2000), tags: z.string().trim().max(1000), takenAt: z.string().trim().max(40) });

export async function getVideos() { await verifySession(); return db.select().from(videos).orderBy(desc(videos.takenAt), desc(videos.createdAt)); }
export async function getVideo(id: string) { await verifySession(); return (await db.select().from(videos).where(eq(videos.id, id)).limit(1))[0] ?? null; }

export async function updateVideo(id: string, formData: FormData) {
  await verifySession();
  const parsed = input.safeParse({ title: value(formData, "title"), description: value(formData, "description"), tags: value(formData, "tags"), takenAt: value(formData, "takenAt") });
  if (!parsed.success) throw new Error("请检查视频信息。");
  const takenAt = parsed.data.takenAt ? new Date(parsed.data.takenAt) : null;
  if (takenAt && Number.isNaN(takenAt.getTime())) throw new Error("拍摄时间格式无效。");
  const tags = [...new Set(parsed.data.tags.split(/[，,]/).map((tag) => tag.trim()).filter(Boolean))].slice(0, 20);
  await db.update(videos).set({ title: parsed.data.title, description: parsed.data.description || null, tags, takenAt, updatedAt: new Date() }).where(eq(videos.id, id));
  revalidatePath("/owner/videos"); revalidatePath(`/owner/videos/${id}`);
}

export async function deleteVideo(id: string) {
  await verifySession();
  const [item] = await db.select({ assetId: mediaAssets.id, key: mediaAssets.storageKey }).from(videos).innerJoin(mediaAssets, eq(mediaAssets.id, videos.originalAssetId)).where(eq(videos.id, id)).limit(1);
  if (!item) redirect("/owner/videos");
  await db.transaction(async (transaction) => { await transaction.delete(videos).where(eq(videos.id, id)); await transaction.delete(mediaAssets).where(eq(mediaAssets.id, item.assetId)); });
  await deleteObject(item.key);
  revalidatePath("/owner/videos");
  redirect("/owner/videos");
}
