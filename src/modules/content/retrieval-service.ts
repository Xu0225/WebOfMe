import "server-only";
import { and, cosineDistance, eq, ilike, isNotNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { embed, isEmbeddingConfigured } from "@/lib/ai-provider";
import { knowledgeChunks, knowledgeDocuments, profiles, projects } from "./schema";

type RetrievalItem = { title: string; content: string; sourceId: string; href: string };

function questionTerms(question: string) {
  const latinWords = question.toLowerCase().match(/[a-z0-9][a-z0-9+#.-]+/g) ?? [];
  const cjkRuns = question.match(/[\u3400-\u9fff]+/g) ?? [];
  const cjkPairs = cjkRuns.flatMap((run) => Array.from({ length: Math.max(0, run.length - 1) }, (_, index) => run.slice(index, index + 2)));
  return [...new Set([...latinWords, ...cjkPairs])].filter((word) => word.length > 1).slice(0, 8);
}

const publicDocumentFilter = and(eq(knowledgeDocuments.visibility, "public"), eq(knowledgeDocuments.aiScope, "public"));
const publicProjectFilter = and(eq(knowledgeDocuments.sourceType, "project"), publicDocumentFilter, eq(projects.status, "published"), eq(projects.visibility, "public"));
const publicProfileFilter = and(eq(knowledgeDocuments.sourceType, "profile"), publicDocumentFilter);
const projectFields = { title: knowledgeDocuments.title, content: knowledgeChunks.content, sourceId: knowledgeDocuments.sourceId, slug: projects.slug };
const profileFields = { title: knowledgeDocuments.title, content: knowledgeChunks.content, sourceId: knowledgeDocuments.sourceId };

async function keywordSearch(question: string) {
  const terms = questionTerms(question);
  const selectProjects = (term?: string) => db.select(projectFields).from(knowledgeChunks).innerJoin(knowledgeDocuments, eq(knowledgeDocuments.id, knowledgeChunks.documentId)).innerJoin(projects, eq(projects.id, knowledgeDocuments.sourceId)).where(and(publicProjectFilter, term ? ilike(knowledgeChunks.content, `%${term}%`) : undefined)).limit(8);
  const selectProfiles = (term?: string) => db.select(profileFields).from(knowledgeChunks).innerJoin(knowledgeDocuments, eq(knowledgeDocuments.id, knowledgeChunks.documentId)).innerJoin(profiles, eq(profiles.id, knowledgeDocuments.sourceId)).where(and(publicProfileFilter, term ? ilike(knowledgeChunks.content, `%${term}%`) : undefined)).limit(8);
  const selectMatches = async (term?: string): Promise<RetrievalItem[]> => {
    const [projectMatches, profileMatches] = await Promise.all([selectProjects(term), selectProfiles(term)]);
    return [...projectMatches.map(({ slug, ...item }) => ({ ...item, href: `/projects/${slug}` })), ...profileMatches.map((item) => ({ ...item, href: "/about" }))];
  };
  const matches = terms.length ? (await Promise.all(terms.map((term) => selectMatches(term)))).flat() : [];
  return [...new Map((matches.length ? matches : await selectMatches()).map((item) => [`${item.sourceId}:${item.content}`, item])).values()].slice(0, 8);
}

async function vectorSearch(question: string) {
  const vectors = await embed([question]);
  if (!vectors?.[0]) return [];
  const distance = cosineDistance(knowledgeChunks.embedding, vectors[0]);
  const [projectMatches, profileMatches] = await Promise.all([
    db.select({ ...projectFields, distance }).from(knowledgeChunks).innerJoin(knowledgeDocuments, eq(knowledgeDocuments.id, knowledgeChunks.documentId)).innerJoin(projects, eq(projects.id, knowledgeDocuments.sourceId)).where(and(publicProjectFilter, isNotNull(knowledgeChunks.embedding))).orderBy(distance).limit(8),
    db.select({ ...profileFields, distance }).from(knowledgeChunks).innerJoin(knowledgeDocuments, eq(knowledgeDocuments.id, knowledgeChunks.documentId)).innerJoin(profiles, eq(profiles.id, knowledgeDocuments.sourceId)).where(and(publicProfileFilter, isNotNull(knowledgeChunks.embedding))).orderBy(distance).limit(8),
  ]);
  return [...projectMatches.map(({ slug, ...item }) => ({ ...item, href: `/projects/${slug}` })), ...profileMatches.map((item) => ({ ...item, href: "/about" }))]
    .sort((left, right) => Number(left.distance) - Number(right.distance)).slice(0, 8);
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
  return { mode: vector.length ? "hybrid" as const : "keyword" as const, items: [...ranks.values()].sort((left, right) => right.score - left.score).slice(0, 8).map(({ item }) => item) };
}
