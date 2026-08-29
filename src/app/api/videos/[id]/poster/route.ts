import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getObject } from "@/lib/storage";
import { mediaAssets, videos } from "@/modules/content/schema";
import { replaceVideoPoster, VideoUploadError } from "@/modules/content/video-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await auth.api.getSession({ headers: await headers() }))) return new NextResponse("Unauthorized", { status: 401 });
  const { id } = await params;
  const [poster] = await db.select({ asset: mediaAssets }).from(videos).innerJoin(mediaAssets, eq(mediaAssets.id, videos.posterAssetId)).where(eq(videos.id, id)).limit(1);
  if (!poster) return new NextResponse("Not found", { status: 404 });
  const data = await getObject(poster.asset.storageKey);
  return new NextResponse(data, { headers: { "Content-Type": poster.asset.mimeType, "Content-Length": String(data.length), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await auth.api.getSession({ headers: await headers() }))) return NextResponse.json({ error: "未登录。" }, { status: 401 });
  const { id } = await params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "请求内容无效。" }, { status: 400 }); }
  const seconds = typeof body === "object" && body !== null && "seconds" in body ? Number(body.seconds) : Number.NaN;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !Number.isFinite(seconds) || seconds < 0 || seconds > 86_400) {
    return NextResponse.json({ error: "请选择有效的视频时间点。" }, { status: 400 });
  }
  try {
    const poster = await replaceVideoPoster(id, seconds);
    return NextResponse.json({ ok: true, poster, version: Date.now() });
  } catch (error) {
    const message = error instanceof VideoUploadError ? error.message : "封面生成失败，请换一个时间点后重试。";
    return NextResponse.json({ error: message }, { status: error instanceof VideoUploadError ? 404 : 500 });
  }
}
