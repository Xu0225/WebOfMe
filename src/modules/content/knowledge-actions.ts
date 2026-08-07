"use server";

import { and, eq, ilike } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { isChatConfigured, isEmbeddingConfigured } from "@/lib/ai-provider";
import { rebuildPublicProjectKnowledge } from "./knowledge-service";
import { knowledgeChunks, knowledgeDocuments, projects } from "./schema";

export async function rebuildPublicKnowledge() {
  await verifySession();
  await rebuildPublicProjectKnowledge();
  revalidatePath("/owner/knowledge");
}

export async function getKnowledgeSummary() {
  await verifySession();
  const documents = await db.select({ id: knowledgeDocuments.id, title: knowledgeDocuments.title, syncStatus: knowledgeDocuments.syncStatus, visibility: knowledgeDocuments.visibility }).from(knowledgeDocuments).where(and(eq(knowledgeDocuments.visibility, "public"), eq(knowledgeDocuments.aiScope, "public")));
  return { documents, configured: isChatConfigured(), embeddingsConfigured: isEmbeddingConfigured() };
}

export async function findPublicKnowledge(question: string) {
  const latinWords = question.toLowerCase().match(/[a-z0-9][a-z0-9+#.-]+/g) ?? [];
  const cjkRuns = question.match(/[\u3400-\u9fff]+/g) ?? [];
  const cjkPairs = cjkRuns.flatMap((run) => Array.from({ length: Math.max(0, run.length - 1) }, (_, index) => run.slice(index, index + 2)));
  const words = [...new Set([...latinWords, ...cjkPairs])].filter((word) => word.length > 1).slice(0, 8);

  const selectMatches = (word?: string) => db.select({
    title: knowledgeDocuments.title,
    content: knowledgeChunks.content,
    sourceId: knowledgeDocuments.sourceId,
    slug: projects.slug,
  }).from(knowledgeChunks)
    .innerJoin(knowledgeDocuments, eq(knowledgeDocuments.id, knowledgeChunks.documentId))
    .innerJoin(projects, eq(projects.id, knowledgeDocuments.sourceId))
    .where(and(
      eq(knowledgeDocuments.sourceType, "project"),
      eq(knowledgeDocuments.visibility, "public"),
      eq(knowledgeDocuments.aiScope, "public"),
      eq(projects.status, "published"),
      eq(projects.visibility, "public"),
      ...(word ? [ilike(knowledgeChunks.content, `%${word}%`)] : []),
    )).limit(4);

  const matches = words.length ? (await Promise.all(words.map((word) => selectMatches(word)))).flat() : [];
  const candidates = matches.length ? matches : await selectMatches();
  return [...new Map(candidates.map((item) => [`${item.sourceId}:${item.content}`, {
    title: item.title,
    content: item.content,
    href: `/projects/${item.slug}`,
  }])).values()].slice(0, 8);
}
