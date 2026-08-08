import "server-only";

import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { albums, projects } from "./schema";

function searchPattern(query: string) {
  return `%${query.replace(/[\\%_]/g, "\\$&")}%`;
}

export async function searchPublicContent(input: string) {
  const query = input.trim().replace(/\s+/g, " ").slice(0, 80);
  if (!query) return { query, projects: [], albums: [] };
  const pattern = searchPattern(query);
  const [projectResults, albumResults] = await Promise.all([
    db.select({ id: projects.id, slug: projects.slug, title: projects.title, description: projects.shortDescription, tags: projects.tags, publishedAt: projects.publishedAt })
      .from(projects)
      .where(and(eq(projects.status, "published"), eq(projects.visibility, "public"), or(ilike(projects.title, pattern), ilike(projects.shortDescription, pattern), ilike(projects.body, pattern), sql<boolean>`${projects.tags}::text ilike ${pattern}`)))
      .orderBy(desc(projects.featured), desc(projects.publishedAt))
      .limit(12),
    db.select({ id: albums.id, title: albums.title, description: albums.description, updatedAt: albums.updatedAt })
      .from(albums)
      .where(and(eq(albums.visibility, "public"), or(ilike(albums.title, pattern), ilike(albums.description, pattern))))
      .orderBy(desc(albums.updatedAt))
      .limit(12),
  ]);
  return { query, projects: projectResults, albums: albumResults };
}
