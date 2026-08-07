import { eq, or } from "drizzle-orm";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { getObject } from "@/lib/storage";
import { mediaAssets, photos } from "@/modules/content/schema";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id)).limit(1);
  if (!asset) return new NextResponse("Not found", { status: 404 });
  const [photo] = await db.select({ visibility: photos.visibility }).from(photos).where(or(eq(photos.originalAssetId, id), eq(photos.thumbnailAssetId, id))).limit(1);
  if (!photo) return new NextResponse("Not found", { status: 404 });
  if (photo.visibility !== "public" && !(await auth.api.getSession({ headers: await headers() }))) return new NextResponse("Unauthorized", { status: 401 });
  const data = await getObject(asset.storageKey);
  return new NextResponse(data, { headers: { "Content-Type": asset.mimeType, "Cache-Control": photo.visibility === "public" ? "public, max-age=86400" : "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
