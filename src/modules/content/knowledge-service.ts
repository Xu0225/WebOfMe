import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { embed, isEmbeddingConfigured } from "@/lib/ai-provider";
import { knowledgeChunks, knowledgeDocuments, projects } from "./schema";

function splitIntoChunks(text: string, size = 1200) {
  const normalized = text.trim();
  const result: string[] = [];
  for (let index = 0; index < normalized.length; index += size) result.push(normalized.slice(index, index + size));
  return result.filter(Boolean);
}

export async function syncPublicProjectKnowledge(projectId: string) {
  await db.delete(knowledgeDocuments).where(and(eq(knowledgeDocuments.sourceType, "project"), eq(knowledgeDocuments.sourceId, projectId)));

  const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  if (!project || project.status !== "published" || project.visibility !== "public" || project.aiScope !== "public") return;

  const pieces = splitIntoChunks(`${project.title}\n${project.shortDescription}\n${project.body}`);
  if (!pieces.length) return;
  let vectors: number[][] | null = null;
  let syncStatus = "ready";
  if (isEmbeddingConfigured()) {
    try { vectors = await embed(pieces); } catch { syncStatus = "degraded"; }
  }
  const [document] = await db.insert(knowledgeDocuments).values({
    sourceType: "project",
    sourceId: project.id,
    title: project.title,
    visibility: "public",
    aiScope: "public",
    syncStatus,
    sourceUpdatedAt: project.updatedAt,
    syncedAt: new Date(),
  }).returning({ id: knowledgeDocuments.id });

  await db.insert(knowledgeChunks).values(pieces.map((content, index) => ({
    documentId: document.id,
    chunkIndex: index,
    content,
    embedding: vectors?.[index] ?? null,
    metadata: { sourceType: "project", sourceId: project.id, slug: project.slug, title: project.title },
  })));
}

export async function rebuildPublicProjectKnowledge() {
  await db.delete(knowledgeDocuments).where(eq(knowledgeDocuments.sourceType, "project"));
  const sources = await db.select({ id: projects.id }).from(projects).where(and(eq(projects.status, "published"), eq(projects.visibility, "public"), eq(projects.aiScope, "public")));
  for (const source of sources) await syncPublicProjectKnowledge(source.id);
  return sources.length;
}
