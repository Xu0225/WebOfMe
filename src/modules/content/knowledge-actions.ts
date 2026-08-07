"use server";

import { and, eq, isNotNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { isChatConfigured, isEmbeddingConfigured } from "@/lib/ai-provider";
import { rebuildPublicProjectKnowledge } from "./knowledge-service";
import { findPublicKnowledge } from "./retrieval-service";
import { knowledgeChunks, knowledgeDocuments } from "./schema";

export async function rebuildPublicKnowledge() {
  await verifySession();
  await rebuildPublicProjectKnowledge();
  revalidatePath("/owner/knowledge");
}

export async function getKnowledgeSummary() {
  await verifySession();
  const documents = await db.select({ id: knowledgeDocuments.id, title: knowledgeDocuments.title, syncStatus: knowledgeDocuments.syncStatus, visibility: knowledgeDocuments.visibility }).from(knowledgeDocuments).where(and(eq(knowledgeDocuments.visibility, "public"), eq(knowledgeDocuments.aiScope, "public")));
  const [{ embedded, chunks }] = await db.select({ embedded: sql<number>`count(*) filter (where ${knowledgeChunks.embedding} is not null)::int`, chunks: sql<number>`count(*)::int` }).from(knowledgeChunks);
  return { documents, configured: isChatConfigured(), embeddingsConfigured: isEmbeddingConfigured(), embedded, chunks };
}

export async function evaluatePublicRetrieval() {
  await verifySession();
  const cases = await db.select({ sourceId: knowledgeDocuments.sourceId, question: knowledgeDocuments.title }).from(knowledgeDocuments).where(and(eq(knowledgeDocuments.visibility, "public"), eq(knowledgeDocuments.aiScope, "public"), isNotNull(knowledgeDocuments.syncedAt))).limit(10);
  if (!cases.length) return { ok: false as const, message: "没有可评估的公开知识。" };
  let top1 = 0; let top3 = 0; let mode: "keyword" | "hybrid" = "keyword";
  for (const item of cases) {
    const result = await findPublicKnowledge(item.question);
    mode = result.mode;
    if (result.items[0]?.sourceId === item.sourceId) top1 += 1;
    if (result.items.slice(0, 3).some((candidate) => candidate.sourceId === item.sourceId)) top3 += 1;
  }
  return { ok: true as const, mode, cases: cases.length, top1: Math.round(top1 / cases.length * 100), top3: Math.round(top3 / cases.length * 100), evaluatedAt: new Date().toISOString() };
}
