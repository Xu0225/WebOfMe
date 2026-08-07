import type { MetadataRoute } from "next";
import { getPublicGallery } from "@/modules/content/media-queries";
import { getPublicProjects } from "@/modules/content/queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.SITE_URL || process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/$/, "");
  const [projects, albums] = await Promise.all([getPublicProjects(), getPublicGallery()]);
  const pages: MetadataRoute.Sitemap = [
    { url: baseUrl, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/projects`, changeFrequency: "weekly", priority: .9 },
    { url: `${baseUrl}/gallery`, changeFrequency: "weekly", priority: .8 },
    { url: `${baseUrl}/resume`, changeFrequency: "monthly", priority: .8 },
    { url: `${baseUrl}/about`, changeFrequency: "monthly", priority: .7 },
    { url: `${baseUrl}/ask`, changeFrequency: "monthly", priority: .6 },
    { url: `${baseUrl}/search`, changeFrequency: "weekly", priority: .6 },
  ];
  return [...pages, ...projects.map((project) => ({ url: `${baseUrl}/projects/${project.slug}`, lastModified: project.publishedAt ?? undefined, changeFrequency: "monthly" as const, priority: .8 })), ...albums.map((album) => ({ url: `${baseUrl}/gallery/${album.id}`, lastModified: album.updatedAt, changeFrequency: "monthly" as const, priority: .7 }))];
}
