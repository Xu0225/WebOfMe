import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.SITE_URL || process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/$/, "");
  return { rules: { userAgent: "*", allow: ["/", "/api/media/"], disallow: ["/owner/", "/login", "/api/auth/", "/api/ask", "/api/health", "/api/media/upload"] }, sitemap: `${baseUrl}/sitemap.xml`, host: baseUrl };
}
