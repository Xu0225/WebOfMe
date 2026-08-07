import "server-only";
import { and, cosineDistance, eq, ilike, isNotNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { embed, isEmbeddingConfigured } from "@/lib/ai-provider";
import { knowledgeChunks, knowledgeDocuments, projects } from "./schema";

type RetrievalItem = { title: string; content: string; sourceId: string; slug: string };

function questionTerms(question: string) {
  const latinWords = question.toLowerCase().match(/[a-z0-9][a-z0-9+#.-]+/g) ?? [];
  const cjkRuns = question.match(/[\u3400-\u9fff]+/g) ?? [];
  const cjkPairs = cjkRuns.flatMap((run) => Array.from({ length: Math.max(0, run.length - 1) }, (_, index) => run.slice(index, index + 2)));
  return [...new Set([...latinWords, ...cjkPairs])].filter((word) => word.length > 1).slice(0, 8);
}

const publicFilter = and(eq(knowledgeDocuments.sourceType, "project"), eq(knowledgeDocuments.visibility, "public"), eq(knowledgeDocuments.aiScope, "public"), eq(projects.status, "published"), eq(projects.visibility, "public"));
const fields = { title: knowledgeDocuments.title, content: knowledgeChunks.content, sourceId: knowledgeDocuments.sourceId, slug: projects.slug };

async function keywordSearch(question: string) {
  const terms = questionTerms(question);
  const selectMatches = (term?: string) => db.select(fields).from(knowledgeChunks).innerJoin(knowledgeDocuments, eq(knowledgeDocuments.id, knowledgeChunks.documentId)).innerJoin(projects, eq(projects.id, knowledgeDocuments.sourceId)).where(and(publicFilter, term ? ilike(knowledgeChunks.content, `%${term}%`) : undefined)).limit(8);
  const matches = terms.length ? (await Promise.all(terms.map((term) => selectMatches(term)))).flat() : [];
  return [...new Map((matches.length ? matches : await selectMatches()).map((item) => [`${item.sourceId}:${item.content}`, item])).values()].slice(0, 8);
}

async function vectorSearch(question: string) {
  const vectors = await embed([question]);
  if (!vectors?.[0]) return [];
  const distance = cosineDistance(knowledgeChunks.embedding, vectors[0]);
  return db.select({ ...fields, distance }).from(knowledgeChunks).innerJoin(knowledgeDocuments, eq(knowledgeDocuments.id, knowledgeChunks.documentId)).innerJoin(projects, eq(projects.id, knowledgeDocuments.sourceId)).where(and(publicFilter, isNotNull(knowledgeChunks.embedding))).orderBy(distance).limit(8);
}

export async function findPublicKnowledge(question: string) {
  const keyword = await keywordSearch(question);
  let vector: Array<RetrievalItem & { distance: unknown }> = [];
  if (isEmbeddingConfigured()) {
    try { vector = await vectorSearch(question); } catch { vector = []; }
  }
  const ranks = new Map<string, { item: RetrievalItem; score: number }>();
  const add = (items: RetrievalItem[], weight: number) => items.forEach((item, index) => {
    const key = `${item.sourceId}:${item.content}`;
    const current = ranks.get(key) ?? { item, score: 0 };
    current.score += weight / (60 + index + 1);
    ranks.set(key, current);
  });
  add(vector, 1.15); add(keyword, 1);
  return { mode: vector.length ? "hybrid" as const : "keyword" as const, items: [...ranks.values()].sort((left, right) => right.score - left.score).slice(0, 8).map(({ item }) => ({ ...item, href: `/projects/${item.slug}` })) };
}
