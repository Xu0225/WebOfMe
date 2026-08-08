import { z } from "zod";
import { auth } from "@/lib/auth";
import { persistVideo, VideoUploadError } from "@/modules/content/video-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && (!host || new URL(origin).host !== host)) return Response.json({ error: "请求来源无效。" }, { status: 403 });
  if (!(await auth.api.getSession({ headers: request.headers }))) return Response.json({ error: "登录已失效，请刷新后重试。" }, { status: 401 });

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) return Response.json({ error: "请选择视频文件。" }, { status: 400 });
    const collection = formData.get("collectionId");
    const collectionId = typeof collection === "string" && collection ? z.string().uuid().parse(collection) : null;
    const video = await persistVideo(file, collectionId);
    return Response.json(video, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof VideoUploadError || error instanceof z.ZodError) {
      return Response.json({ error: error instanceof VideoUploadError ? error.message : "所选视频集无效。" }, { status: 400 });
    }
    console.error("Video upload persistence failed", error);
    return Response.json({ error: "视频保存失败，请稍后重试。" }, { status: 500 });
  }
}
