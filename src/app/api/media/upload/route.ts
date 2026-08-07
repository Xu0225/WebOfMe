import { auth } from "@/lib/auth";
import { PhotoUploadError, persistPhoto } from "@/modules/content/media-service";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && (!host || new URL(origin).host !== host)) return Response.json({ error: "请求来源无效。" }, { status: 403 });
  if (!(await auth.api.getSession({ headers: request.headers }))) return Response.json({ error: "登录已失效，请刷新后重新登录。" }, { status: 401 });
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) return Response.json({ error: "请选择照片文件。" }, { status: 400 });
    const albumValue = formData.get("albumId");
    const albumId = typeof albumValue === "string" && albumValue ? z.string().uuid().parse(albumValue) : null;
    const photo = await persistPhoto(file, albumId);
    return Response.json({ id: photo.id }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof PhotoUploadError || error instanceof z.ZodError) return Response.json({ error: error instanceof PhotoUploadError ? error.message : "所选相册无效。" }, { status: 400 });
    return Response.json({ error: "照片处理失败，请稍后重试。" }, { status: 500 });
  }
}
