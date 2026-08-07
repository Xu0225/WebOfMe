"use server";

import { and, eq, ilike, isNull, isNotNull, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { syncPublicProjectKnowledge } from "./knowledge-service";
import { diaryEntries, projects } from "./schema";

const diaryInput = z.object({
  title: z.string().trim().min(1).max(160),
  body: z.string().max(100_000),
  mood: z.string().trim().max(32).optional(),
});
const projectInput = z.object({ title: z.string().trim().min(1).max(160), slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9-]+$/), shortDescription: z.string().trim().min(1).max(500), body: z.string().max(100_000) });
const projectPublishingInput = z.object({
  status: z.enum(["draft", "published", "archived"]),
  visibility: z.enum(["public", "private", "draft"]),
  aiScope: z.enum(["none", "public"]),
  featured: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

function formValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function createDiary(formData: FormData) {
  await verifySession();
  const input = diaryInput.safeParse({ title: formValue(formData, "title") || "未命名日记", body: formValue(formData, "body"), mood: formValue(formData, "mood") || undefined });
  if (!input.success) throw new Error("请检查标题和正文内容。");
  const [entry] = await db.insert(diaryEntries).values({ title: input.data.title, body: input.data.body, mood: input.data.mood, status: "draft", visibility: "private", aiScope: "none" }).returning({ id: diaryEntries.id });
  revalidatePath("/owner"); revalidatePath("/owner/diary");
  redirect(`/owner/diary/${entry.id}`);
}

export async function updateDiary(id: string, formData: FormData) {
  await verifySession();
  const input = diaryInput.safeParse({ title: formValue(formData, "title"), body: formValue(formData, "body"), mood: formValue(formData, "mood") || undefined });
  if (!input.success) throw new Error("请检查标题和正文内容。");
  await db.update(diaryEntries).set({ title: input.data.title, body: input.data.body, mood: input.data.mood, updatedAt: new Date() }).where(eq(diaryEntries.id, id));
  revalidatePath("/owner"); revalidatePath("/owner/diary"); revalidatePath(`/owner/diary/${id}`);
}

export async function trashDiary(id: string) {
  await verifySession();
  await db.update(diaryEntries).set({ status: "trash", deletedAt: new Date(), updatedAt: new Date() }).where(eq(diaryEntries.id, id));
  revalidatePath("/owner"); revalidatePath("/owner/diary");
  redirect("/owner/diary");
}

export async function archiveDiary(id: string) {
  await verifySession();
  await db.update(diaryEntries).set({ status: "archived", updatedAt: new Date() }).where(and(eq(diaryEntries.id, id), isNull(diaryEntries.deletedAt)));
  revalidatePath("/owner"); revalidatePath("/owner/diary"); revalidatePath(`/owner/diary/${id}`);
}

export async function unarchiveDiary(id: string) {
  await verifySession();
  await db.update(diaryEntries).set({ status: "draft", updatedAt: new Date() }).where(and(eq(diaryEntries.id, id), isNull(diaryEntries.deletedAt)));
  revalidatePath("/owner"); revalidatePath("/owner/diary"); revalidatePath(`/owner/diary/${id}`);
}

export async function restoreDiary(id: string) {
  await verifySession();
  await db.update(diaryEntries).set({ status: "draft", deletedAt: null, updatedAt: new Date() }).where(eq(diaryEntries.id, id));
  revalidatePath("/owner"); revalidatePath("/owner/diary"); revalidatePath(`/owner/diary/${id}`);
  redirect(`/owner/diary/${id}`);
}

export async function deleteDiaryPermanently(id: string) {
  await verifySession();
  await db.delete(diaryEntries).where(and(eq(diaryEntries.id, id), eq(diaryEntries.status, "trash"), isNotNull(diaryEntries.deletedAt)));
  revalidatePath("/owner"); revalidatePath("/owner/diary");
  redirect("/owner/diary?status=trash");
}

export async function getDiaryEntries(filters?: { query?: string; status?: "active" | "archived" | "trash" }) {
  await verifySession();
  const query = filters?.query?.trim();
  const status = filters?.status ?? "active";
  const statusFilter = status === "trash" ? isNotNull(diaryEntries.deletedAt) : and(isNull(diaryEntries.deletedAt), status === "archived" ? eq(diaryEntries.status, "archived") : or(eq(diaryEntries.status, "draft"), eq(diaryEntries.status, "published")));
  return db.select({ id: diaryEntries.id, title: diaryEntries.title, body: diaryEntries.body, mood: diaryEntries.mood, recordedAt: diaryEntries.recordedAt, status: diaryEntries.status }).from(diaryEntries).where(and(statusFilter, query ? or(ilike(diaryEntries.title, `%${query}%`), ilike(diaryEntries.body, `%${query}%`), ilike(diaryEntries.mood, `%${query}%`)) : undefined)).orderBy(diaryEntries.recordedAt);
}

export async function getDiaryEntry(id: string) {
  await verifySession();
  const rows = await db.select().from(diaryEntries).where(eq(diaryEntries.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function createProject(formData: FormData) {
  await verifySession();
  const input = projectInput.safeParse({ title: formValue(formData, "title"), slug: formValue(formData, "slug"), shortDescription: formValue(formData, "shortDescription"), body: formValue(formData, "body") });
  if (!input.success) throw new Error("请检查项目标题、英文 slug 和描述。");
  const [project] = await db.insert(projects).values({ ...input.data, status: "draft", visibility: "draft", aiScope: "none" }).returning({ id: projects.id });
  revalidatePath("/owner/projects");
  redirect(`/owner/projects/${project.id}`);
}

export async function updateProject(id: string, formData: FormData) {
  await verifySession();
  const input = projectInput.safeParse({ title: formValue(formData, "title"), slug: formValue(formData, "slug"), shortDescription: formValue(formData, "shortDescription"), body: formValue(formData, "body") });
  const publishing = projectPublishingInput.safeParse({ status: formValue(formData, "status"), visibility: formValue(formData, "visibility"), aiScope: formValue(formData, "aiScope"), featured: formData.get("featured") === "on", sortOrder: formValue(formData, "sortOrder") || "0" });
  if (!input.success || !publishing.success) throw new Error("请检查项目内容和发布设置。");

  const [existing] = await db.select({ slug: projects.slug, publishedAt: projects.publishedAt }).from(projects).where(eq(projects.id, id)).limit(1);
  if (!existing) throw new Error("项目不存在。");
  const isPublic = publishing.data.status === "published" && publishing.data.visibility === "public";
  const nextPublishing = {
    ...publishing.data,
    featured: publishing.data.featured ? 1 : 0,
    visibility: isPublic ? "public" as const : publishing.data.visibility === "public" ? "draft" as const : publishing.data.visibility,
    aiScope: isPublic && publishing.data.aiScope === "public" ? "public" as const : "none" as const,
    publishedAt: isPublic ? existing.publishedAt ?? new Date() : null,
  };

  await db.update(projects).set({ ...input.data, ...nextPublishing, updatedAt: new Date() }).where(eq(projects.id, id));
  await syncPublicProjectKnowledge(id);
  revalidatePath("/"); revalidatePath("/projects"); revalidatePath("/owner/projects"); revalidatePath("/owner/knowledge"); revalidatePath(`/owner/projects/${id}`); revalidatePath(`/projects/${existing.slug}`); revalidatePath(`/projects/${input.data.slug}`);
}

export async function getProjects() {
  await verifySession();
  return db.select({ id: projects.id, slug: projects.slug, title: projects.title, shortDescription: projects.shortDescription, status: projects.status, visibility: projects.visibility, aiScope: projects.aiScope, updatedAt: projects.updatedAt }).from(projects).orderBy(projects.sortOrder, projects.updatedAt);
}

export async function getProject(id: string) {
  await verifySession();
  const rows = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  return rows[0] ?? null;
}
