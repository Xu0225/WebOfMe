import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getObject } from "@/lib/storage";
import { mediaAssets, videos } from "@/modules/content/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await auth.api.getSession({ headers: await headers() }))) return new NextResponse("Unauthorized", { status: 401 });
  const { id } = await params;
  const [poster] = await db.select({ asset: mediaAssets }).from(videos).innerJoin(mediaAssets, eq(mediaAssets.id, videos.posterAssetId)).where(eq(videos.id, id)).limit(1);
  if (!poster) return new NextResponse("Not found", { status: 404 });
  const data = await getObject(poster.asset.storageKey);
  return new NextResponse(data, { headers: { "Content-Type": poster.asset.mimeType, "Content-Length": String(data.length), "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff" } });
}
