import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getObject, getObjectRange } from "@/lib/storage";
import { mediaAssets, videos } from "@/modules/content/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await auth.api.getSession({ headers: await headers() }))) return new NextResponse("Unauthorized", { status: 401 });
  const { id } = await params;
  const [video] = await db.select({ visibility: videos.visibility, asset: mediaAssets }).from(videos).innerJoin(mediaAssets, eq(mediaAssets.id, videos.originalAssetId)).where(eq(videos.id, id)).limit(1);
  if (!video) return new NextResponse("Not found", { status: 404 });
  const range = request.headers.get("range");
  const common = { "Content-Type": video.asset.mimeType, "Accept-Ranges": "bytes", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  if (!range) { const data = await getObject(video.asset.storageKey); return new NextResponse(data, { headers: { ...common, "Content-Length": String(data.length) } }); }
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const size = video.asset.byteSize;
  if (!match || (!match[1] && !match[2])) return new NextResponse("Invalid range", { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  let start: number; let end: number;
  if (!match[1]) { const suffixLength = Number(match[2]); if (!Number.isInteger(suffixLength) || suffixLength <= 0) return new NextResponse("Range not satisfiable", { status: 416, headers: { "Content-Range": `bytes */${size}` } }); start = Math.max(0, size - suffixLength); end = size - 1; }
  else { start = Number(match[1]); end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1; }
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > end || start >= size) return new NextResponse("Range not satisfiable", { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  const data = await getObjectRange(video.asset.storageKey, start, end);
  return new NextResponse(data, { status: 206, headers: { ...common, "Content-Length": String(data.length), "Content-Range": `bytes ${start}-${end}/${size}` } });
}
