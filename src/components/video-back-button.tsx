"use client";

import { useRouter } from "next/navigation";

export function VideoBackButton({ fallback = "/owner/videos", className }: { fallback?: string; className?: string }) {
  const router = useRouter();
  return <button className={className} type="button" onClick={() => { if (window.history.length > 1) router.back(); else router.push(fallback); }}>← 返回上一页</button>;
}
