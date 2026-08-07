"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function PageViewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (navigator.doNotTrack === "1" || pathname.startsWith("/owner") || pathname.startsWith("/login")) return;
    const key = `webofxu-view:${new Date().toISOString().slice(0, 10)}:${pathname}`;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "pending"); } catch { /* Storage can be unavailable in hardened browser modes. */ }
    void fetch("/api/analytics/view", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: pathname }), keepalive: true }).then((response) => { if (!response.ok) try { sessionStorage.removeItem(key); } catch {} }).catch(() => { try { sessionStorage.removeItem(key); } catch {} });
  }, [pathname]);
  return null;
}
