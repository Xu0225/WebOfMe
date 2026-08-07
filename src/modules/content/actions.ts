"use server";

import { and, desc, eq, gt, ilike, isNull, isNotNull, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { syncPublicProjectKnowledge } from "./knowledge-service";
import { diaryEntries, diaryRevisions, knowledgeDocuments, mediaAssets, photos, projectNotes, projects } from "./schema";

const diaryInput = z.object({
  title: z.string().trim().min(1).max(160),
  body: z.string().max(100_000),
  mood: z.string().trim().max(32).optional(),
  recordedAt: z.string().trim().max(40).optional(),
  tags: z.string().max(1000).optional(),
});
const projectInput = z.object({ title: z.string().trim().min(1).max(160), slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9-]+$/), shortDescription: z.string().trim().min(1).max(500), body: z.string().max(100_000), tags: z.string().max(1000), repositoryUrl: z.union([z.literal(""), z.string().url().max(500)]), demoUrl: z.union([z.literal(""), z.string().url().max(500)]) });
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

function commaList(value: string) {
  return [...new Set(value.split(/[，,]/).map((item) => item.trim()).filter(Boolean))].slice(0, 20);
}

function parseDiaryValues(input: { title: string; body: string; mood?: string; recordedAt?: string; tags?: string }) {
  const parsed = diaryInput.safeParse(input);
  if (!parsed.success) throw new Error("请检查标题、日期、标签和正文内容。");
  const recordedAt = parsed.data.recordedAt ? new Date(parsed.data.recordedAt) : new Date();
  if (Number.isNaN(recordedAt.getTime())) throw new Error("记录日期格式无效。");
  return { title: parsed.data.title, body: parsed.data.body, mood: parsed.data.mood, recordedAt, tags: commaList(parsed.data.tags ?? "") };
}

function diaryValues(formData: FormData) {
  return parseDiaryValues({ title: formValue(formData, "title") || "未命名日记", body: formValue(formData, "body"), mood: formValue(formData, "mood") || undefined, recordedAt: formValue(formData, "recordedAt") || undefined, tags: formValue(formData, "tags") });
}

type DiaryValues = ReturnType<typeof parseDiaryValues>;

async function captureDiaryRevision(id: string, next: DiaryValues, reason: "autosave" | "manual" | "restore", force = false) {
  const [current] = await db.select().from(diaryEntries).where(eq(diaryEntries.id, id)).limit(1);
  if (!current) return false;
  const unchanged = current.title === next.title && current.body === next.body && (current.mood ?? "") === (next.mood ?? "") && current.recordedAt.getTime() === next.recordedAt.getTime() && JSON.stringify(current.tags) === JSON.stringify(next.tags);
  if (unchanged) return false;
  if (!force) {
    const cutoff = new Date(Date.now() - 10 * 60_000);
    const recent = await db.select({ id: diaryRevisions.id }).from(diaryRevisions).where(and(eq(diaryRevisions.diaryEntryId, id), gt(diaryRevisions.createdAt, cutoff))).limit(1);
    if (recent.length) return false;
  }
  await db.insert(diaryRevisions).values({ diaryEntryId: id, title: current.title, body: current.body, mood: current.mood, tags: current.tags, recordedAt: current.recordedAt, reason });
  return true;
}

function projectValues(formData: FormData) {
  const parsed = projectInput.safeParse({ title: formValue(formData, "title"), slug: formValue(formData, "slug"), shortDescription: formValue(formData, "shortDescription"), body: formValue(formData, "body"), tags: formValue(formData, "tags"), repositoryUrl: formValue(formData, "repositoryUrl"), demoUrl: formValue(formData, "demoUrl") });
  if (!parsed.success) throw new Error("请检查项目标题、英文 slug、描述和链接。");
  return { ...parsed.data, tags: commaList(parsed.data.tags), repositoryUrl: parsed.data.repositoryUrl || null, demoUrl: parsed.data.demoUrl || null };
}

export async function createDiary(formData: FormData) {
  await verifySession();
  const input = diaryValues(formData);
  const [entry] = await db.insert(diaryEntries).values({ ...input, status: "draft", visibility: "private", aiScope: "none" }).returning({ id: diaryEntries.id });
  revalidatePath("/owner"); revalidatePath("/owner/diary");
  redirect(`/owner/diary/${entry.id}`);
}

export async function updateDiary(id: string, formData: FormData) {
  await verifySession();
  const input = diaryValues(formData);
  await captureDiaryRevision(id, input, "manual", true);
  await db.update(diaryEntries).set({ ...input, updatedAt: new Date() }).where(eq(diaryEntries.id, id));
  revalidatePath("/owner"); revalidatePath("/owner/diary"); revalidatePath(`/owner/diary/${id}`);
}

export async function autoSaveDiary(id: string, draft: { title: string; body: string; mood: string; recordedAt: string; tags: string }) {
  await verifySession();
  if (!z.string().uuid().safeParse(id).success) return { ok: false as const, message: "日记标识无效，请刷新页面后重试。" };
  let input: ReturnType<typeof parseDiaryValues>;
  try {
    input = parseDiaryValues({ ...draft, title: draft.title || "未命名日记", mood: draft.mood || undefined, recordedAt: draft.recordedAt || undefined });
  } catch {
    return { ok: false as const, message: "请检查标题、日期、标签和正文内容。" };
  }
  try {
    const savedAt = new Date();
    await captureDiaryRevision(id, input, "autosave");
    const rows = await db.update(diaryEntries).set({ ...input, updatedAt: savedAt }).where(and(eq(diaryEntries.id, id), isNull(diaryEntries.deletedAt))).returning({ id: diaryEntries.id });
    if (!rows.length) return { ok: false as const, message: "日记不存在或已进入回收站。" };
    return { ok: true as const, savedAt: savedAt.toISOString() };
  } catch {
    return { ok: false as const, message: "自动保存失败，请检查连接后重试。" };
  }
}

export async function trashDiary(id: string, formData: FormData) {
  await verifySession();
  const input = diaryValues(formData);
  await captureDiaryRevision(id, input, "manual", true);
  await db.update(diaryEntries).set({ ...input, status: "trash", deletedAt: new Date(), updatedAt: new Date() }).where(eq(diaryEntries.id, id));
  revalidatePath("/owner"); revalidatePath("/owner/diary");
  redirect("/owner/diary");
}

export async function archiveDiary(id: string, formData: FormData) {
  await verifySession();
  const input = diaryValues(formData);
  await captureDiaryRevision(id, input, "manual", true);
  await db.update(diaryEntries).set({ ...input, status: "archived", updatedAt: new Date() }).where(and(eq(diaryEntries.id, id), isNull(diaryEntries.deletedAt)));
  revalidatePath("/owner"); revalidatePath("/owner/diary"); revalidatePath(`/owner/diary/${id}`);
}

export async function unarchiveDiary(id: string, formData: FormData) {
  await verifySession();
  const input = diaryValues(formData);
  await captureDiaryRevision(id, input, "manual", true);
  await db.update(diaryEntries).set({ ...input, status: "draft", updatedAt: new Date() }).where(and(eq(diaryEntries.id, id), isNull(diaryEntries.deletedAt)));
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
  return db.select({ id: diaryEntries.id, title: diaryEntries.title, body: diaryEntries.body, mood: diaryEntries.mood, tags: diaryEntries.tags, recordedAt: diaryEntries.recordedAt, status: diaryEntries.status }).from(diaryEntries).where(and(statusFilter, query ? or(ilike(diaryEntries.title, `%${query}%`), ilike(diaryEntries.body, `%${query}%`), ilike(diaryEntries.mood, `%${query}%`)) : undefined)).orderBy(desc(diaryEntries.recordedAt));
}

export async function getDiaryEntry(id: string) {
  await verifySession();
  const rows = await db.select().from(diaryEntries).where(eq(diaryEntries.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function getDiaryRevisions(id: string) {
  await verifySession();
  return db.select().from(diaryRevisions).where(eq(diaryRevisions.diaryEntryId, id)).orderBy(desc(diaryRevisions.createdAt)).limit(30);
}

export async function restoreDiaryRevision(entryId: string, revisionId: string) {
  await verifySession();
  if (!z.string().uuid().safeParse(entryId).success || !z.string().uuid().safeParse(revisionId).success) throw new Error("历史版本标识无效。");
  const [revision] = await db.select().from(diaryRevisions).where(and(eq(diaryRevisions.id, revisionId), eq(diaryRevisions.diaryEntryId, entryId))).limit(1);
  if (!revision) throw new Error("历史版本不存在。");
  const next = { title: revision.title, body: revision.body, mood: revision.mood ?? undefined, tags: revision.tags, recordedAt: revision.recordedAt };
  await captureDiaryRevision(entryId, next, "restore", true);
  await db.update(diaryEntries).set({ title: revision.title, body: revision.body, mood: revision.mood, tags: revision.tags, recordedAt: revision.recordedAt, updatedAt: new Date() }).where(and(eq(diaryEntries.id, entryId), isNull(diaryEntries.deletedAt)));
  revalidatePath("/owner"); revalidatePath("/owner/diary"); revalidatePath(`/owner/diary/${entryId}`);
}

export async function createProject(formData: FormData) {
  await verifySession();
  const input = projectValues(formData);
  const [project] = await db.insert(projects).values({ ...input, status: "draft", visibility: "draft", aiScope: "none" }).returning({ id: projects.id });
  revalidatePath("/owner/projects");
  redirect(`/owner/projects/${project.id}`);
}

export async function updateProject(id: string, formData: FormData) {
  await verifySession();
  const input = projectValues(formData);
  const publishing = projectPublishingInput.safeParse({ status: formValue(formData, "status"), visibility: formValue(formData, "visibility"), aiScope: formValue(formData, "aiScope"), featured: formData.get("featured") === "on", sortOrder: formValue(formData, "sortOrder") || "0" });
  if (!publishing.success) throw new Error("请检查项目内容和发布设置。");

  const coverAssetId = formValue(formData, "coverAssetId");
  if (coverAssetId && (!z.string().uuid().safeParse(coverAssetId).success || !(await db.select({ id: mediaAssets.id }).from(mediaAssets).where(eq(mediaAssets.id, coverAssetId)).limit(1)).length)) throw new Error("项目封面不存在。");
  const [existing] = await db.select({ slug: projects.slug, publishedAt: projects.publishedAt }).from(projects).where(eq(projects.id, id)).limit(1);
  if (!existing) throw new Error("项目不存在。");
  const isPublic = publishing.data.status === "published" && publishing.data.visibility === "public";
  if (isPublic && coverAssetId && !(await db.select({ id: photos.id }).from(photos).where(and(eq(photos.thumbnailAssetId, coverAssetId), eq(photos.visibility, "public"))).limit(1)).length) throw new Error("公开项目只能使用公开照片作为封面。");
  const nextPublishing = {
    ...publishing.data,
    featured: publishing.data.featured ? 1 : 0,
    visibility: isPublic ? "public" as const : publishing.data.visibility === "public" ? "draft" as const : publishing.data.visibility,
    aiScope: isPublic && publishing.data.aiScope === "public" ? "public" as const : "none" as const,
    publishedAt: isPublic ? existing.publishedAt ?? new Date() : null,
  };

  await db.update(projects).set({ ...input, ...nextPublishing, coverAssetId: coverAssetId || null, updatedAt: new Date() }).where(eq(projects.id, id));
  await syncPublicProjectKnowledge(id);
  revalidatePath("/"); revalidatePath("/projects"); revalidatePath("/owner/projects"); revalidatePath("/owner/knowledge"); revalidatePath(`/owner/projects/${id}`); revalidatePath(`/projects/${existing.slug}`); revalidatePath(`/projects/${input.slug}`);
}

export async function deleteProject(id: string) {
  await verifySession();
  await db.transaction(async (transaction) => {
    await transaction.delete(knowledgeDocuments).where(and(eq(knowledgeDocuments.sourceType, "project"), eq(knowledgeDocuments.sourceId, id)));
    await transaction.delete(projects).where(eq(projects.id, id));
  });
  revalidatePath("/"); revalidatePath("/projects"); revalidatePath("/owner/projects"); revalidatePath("/owner/knowledge");
  redirect("/owner/projects");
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

export async function getProjectNotes(projectId: string) {
  await verifySession();
  return db.select().from(projectNotes).where(eq(projectNotes.projectId, projectId)).orderBy(desc(projectNotes.updatedAt));
}

export async function saveProjectNote(projectId: string, formData: FormData) {
  await verifySession();
  if (!z.string().uuid().safeParse(projectId).success) throw new Error("项目标识无效。");
  const body = formValue(formData, "noteBody").trim();
  if (!body || body.length > 100_000) throw new Error("笔记内容不能为空且不能超过 100000 字。");
  await db.insert(projectNotes).values({ projectId, body });
  revalidatePath(`/owner/projects/${projectId}`);
}

export async function deleteProjectNote(projectId: string, noteId: string) {
  await verifySession();
  if (!z.string().uuid().safeParse(projectId).success || !z.string().uuid().safeParse(noteId).success) throw new Error("笔记标识无效。");
  await db.delete(projectNotes).where(and(eq(projectNotes.id, noteId), eq(projectNotes.projectId, projectId)));
  revalidatePath(`/owner/projects/${projectId}`);
}
