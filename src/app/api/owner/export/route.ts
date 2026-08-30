import { auth } from "@/lib/auth";
import { createPortableArchive, diariesAsMarkdown, photosAsCsv, readPortableContent } from "@/modules/content/export-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function download(body: string, filename: string, contentType: string) {
  return new Response(body, { headers: { "Content-Type": contentType, "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}

export async function GET(request: Request) {
  if (!(await auth.api.getSession({ headers: request.headers }))) return Response.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const format = new URL(request.url).searchParams.get("format") ?? "json";
  const data = await readPortableContent();
  const date = new Date().toISOString().slice(0, 10);
  if (format === "json") return download(JSON.stringify(data, null, 2), `web-of-me-content-${date}.json`, "application/json; charset=utf-8");
  if (format === "diary-markdown") return download(diariesAsMarkdown(data), `web-of-me-diaries-${date}.md`, "text/markdown; charset=utf-8");
  if (format === "photo-manifest") return download(photosAsCsv(data, new URL(request.url).origin), `web-of-me-photos-${date}.csv`, "text/csv; charset=utf-8");
  if (format === "archive") return new Response(await createPortableArchive(data, new URL(request.url).origin, request.signal), { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="web-of-me-portable-${date}.zip"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  return Response.json({ error: "Unsupported export format" }, { status: 400, headers: { "Cache-Control": "no-store" } });
}
