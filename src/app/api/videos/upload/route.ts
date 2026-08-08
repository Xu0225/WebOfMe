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
    const file = (await request.formData()).get("file");
    if (!(file instanceof File)) return Response.json({ error: "请选择视频文件。" }, { status: 400 });
    const video = await persistVideo(file);
    return Response.json(video, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof VideoUploadError) return Response.json({ error: error.message }, { status: 400 });
    return Response.json({ error: "视频保存失败，请稍后重试。" }, { status: 500 });
  }
}
