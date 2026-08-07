import { auth } from "@/lib/auth";
import { normalizeTrackablePath, recordPageView } from "@/modules/content/analytics-service";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    let originHost = "";
    try { originHost = new URL(origin).host.toLowerCase(); } catch { return Response.json({ error: "Invalid origin" }, { status: 403 }); }
    const allowedHosts = [request.headers.get("host"), request.headers.get("x-forwarded-host")?.split(",")[0], new URL(request.url).host].filter(Boolean).map((host) => host!.trim().toLowerCase());
    if (!allowedHosts.includes(originHost)) return Response.json({ error: "Invalid origin" }, { status: 403 });
  }
  if (Number(request.headers.get("content-length") ?? 0) > 1024) return Response.json({ error: "Payload too large" }, { status: 413 });
  if (await auth.api.getSession({ headers: request.headers })) return new Response(null, { status: 204 });
  const body = await request.json().catch(() => null);
  const path = await normalizeTrackablePath(body?.path);
  if (!path) return Response.json({ error: "Unsupported public path" }, { status: 400 });
  await recordPageView(path);
  return new Response(null, { status: 204 });
}
