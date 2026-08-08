import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getObject } from "@/lib/storage";
import { mediaAssets, videos } from "@/modules/content/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await auth.api.getSession({ headers: await headers() }))) return new NextResponse("Unauthorized", { status: 401 });
  const { id } = await params;
  const [video] = await db.select({ visibility: videos.visibility, asset: mediaAssets }).from(videos).innerJoin(mediaAssets, eq(mediaAssets.id, videos.originalAssetId)).where(eq(videos.id, id)).limit(1);
  if (!video) return new NextResponse("Not found", { status: 404 });
  const data = await getObject(video.asset.storageKey);
  const range = request.headers.get("range");
  const common = { "Content-Type": video.asset.mimeType, "Accept-Ranges": "bytes", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  if (!range) return new NextResponse(data, { headers: { ...common, "Content-Length": String(data.length) } });
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match) return new NextResponse("Invalid range", { status: 416, headers: { "Content-Range": `bytes */${data.length}` } });
  const start = match[1] ? Number(match[1]) : 0;
  const end = match[2] ? Math.min(Number(match[2]), data.length - 1) : data.length - 1;
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > end || start >= data.length) return new NextResponse("Range not satisfiable", { status: 416, headers: { "Content-Range": `bytes */${data.length}` } });
  return new NextResponse(data.subarray(start, end + 1), { status: 206, headers: { ...common, "Content-Length": String(end - start + 1), "Content-Range": `bytes ${start}-${end}/${data.length}` } });
}
