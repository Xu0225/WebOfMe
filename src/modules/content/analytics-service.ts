import "server-only";

import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { albums, pageViews, projects } from "./schema";

const publicPages = new Set(["/", "/projects", "/gallery", "/resume", "/about", "/ask", "/search"]);

export async function normalizeTrackablePath(input: unknown) {
  if (typeof input !== "string" || input.length > 180) return null;
  const path = input.replace(/\/+$/, "") || "/";
  if (publicPages.has(path)) return path;
  const project = path.match(/^\/projects\/([^/]+)$/);
  if (project) {
    let slug: string;
    try { slug = decodeURIComponent(project[1]); } catch { return null; }
    const row = await db.select({ id: projects.id }).from(projects).where(and(eq(projects.slug, slug), eq(projects.status, "published"), eq(projects.visibility, "public"))).limit(1);
    return row.length ? path : null;
  }
  const album = path.match(/^\/gallery\/([0-9a-f-]{36})$/i);
  if (album) {
    const row = await db.select({ id: albums.id }).from(albums).where(and(eq(albums.id, album[1]), eq(albums.visibility, "public"))).limit(1);
    return row.length ? path : null;
  }
  return null;
}

export async function recordPageView(path: string) {
  const day = new Date().toISOString().slice(0, 10);
  await db.insert(pageViews).values({ day, path, views: 1 }).onConflictDoUpdate({ target: [pageViews.day, pageViews.path], set: { views: sql`${pageViews.views} + 1`, updatedAt: new Date() } });
}

export async function getAnalyticsSummary(days = 30) {
  await verifySession();
  const cutoff = new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10);
  const rows = await db.select().from(pageViews).where(gte(pageViews.day, cutoff)).orderBy(desc(pageViews.day), desc(pageViews.views));
  const daily = new Map<string, number>();
  const paths = new Map<string, number>();
  for (const row of rows) {
    daily.set(row.day, (daily.get(row.day) ?? 0) + row.views);
    paths.set(row.path, (paths.get(row.path) ?? 0) + row.views);
  }
  return { total: rows.reduce((sum, row) => sum + row.views, 0), daily: [...daily].map(([day, views]) => ({ day, views })).sort((a, b) => a.day.localeCompare(b.day)), paths: [...paths].map(([path, views]) => ({ path, views })).sort((a, b) => b.views - a.views).slice(0, 12) };
}
