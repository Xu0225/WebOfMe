import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { projects } from "./schema";

const publicProjectFields = {
  id: projects.id,
  slug: projects.slug,
  title: projects.title,
  shortDescription: projects.shortDescription,
  body: projects.body,
  coverAssetId: projects.coverAssetId,
  tags: projects.tags,
  repositoryUrl: projects.repositoryUrl,
  demoUrl: projects.demoUrl,
  featured: projects.featured,
  sortOrder: projects.sortOrder,
  publishedAt: projects.publishedAt,
};

const publicProjectFilter = and(eq(projects.status, "published"), eq(projects.visibility, "public"));

export async function getPublicProjects() {
  return db.select(publicProjectFields).from(projects).where(publicProjectFilter).orderBy(desc(projects.featured), projects.sortOrder, desc(projects.publishedAt));
}

export async function getFeaturedPublicProjects(limit = 2) {
  return db.select(publicProjectFields).from(projects).where(and(publicProjectFilter, eq(projects.featured, 1))).orderBy(projects.sortOrder, desc(projects.publishedAt)).limit(limit);
}

export async function getPublicProject(slug: string) {
  const rows = await db.select(publicProjectFields).from(projects).where(and(publicProjectFilter, eq(projects.slug, slug))).limit(1);
  return rows[0] ?? null;
}
