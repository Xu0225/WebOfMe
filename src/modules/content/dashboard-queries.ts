import "server-only";

import { count, desc, eq, isNull, or } from "drizzle-orm";
import { verifySession } from "@/lib/dal";
import { db } from "@/lib/db";
import { isChatConfigured } from "@/lib/ai-provider";
import { diaryEntries, knowledgeDocuments, photos, projects } from "./schema";

export async function getDashboardSummary() {
  await verifySession();
  const [diaryCount, photoCount, projectCount, knowledgeCount, recentDiaries, recentProjects] = await Promise.all([
    db.select({ value: count() }).from(diaryEntries).where(isNull(diaryEntries.deletedAt)),
    db.select({ value: count() }).from(photos),
    db.select({ value: count() }).from(projects),
    db.select({ value: count() }).from(knowledgeDocuments).where(eq(knowledgeDocuments.visibility, "public")),
    db.select({ id: diaryEntries.id, title: diaryEntries.title, recordedAt: diaryEntries.recordedAt }).from(diaryEntries).where(andActiveDiary()).orderBy(desc(diaryEntries.updatedAt)).limit(4),
    db.select({ id: projects.id, title: projects.title, status: projects.status, updatedAt: projects.updatedAt }).from(projects).orderBy(desc(projects.updatedAt)).limit(4),
  ]);
  return {
    counts: { diaries: diaryCount[0]?.value ?? 0, photos: photoCount[0]?.value ?? 0, projects: projectCount[0]?.value ?? 0, knowledge: knowledgeCount[0]?.value ?? 0 },
    recentDiaries,
    recentProjects,
    aiConfigured: isChatConfigured(),
  };
}

function andActiveDiary() {
  return or(eq(diaryEntries.status, "draft"), eq(diaryEntries.status, "published"), eq(diaryEntries.status, "archived"));
}
