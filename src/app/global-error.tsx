"use client";

export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <html lang="zh-CN"><body style={{ margin: 0, background: "#071014", color: "#e8f3f4", fontFamily: "system-ui, sans-serif" }}><main style={{ width: "min(calc(100% - 40px), 720px)", minHeight: "100vh", margin: "auto", display: "grid", alignContent: "center" }}><small style={{ color: "#6ee7d8", letterSpacing: ".12em" }}>SYSTEM / RECOVERY</small><h1 style={{ margin: "18px 0 10px", fontSize: "clamp(36px, 7vw, 62px)" }}>站点需要重新连接。</h1><p style={{ color: "#82969b", lineHeight: 1.8 }}>根页面发生了意外错误。不会显示内部错误详情，也不会影响已经保存的数据。</p>{error.digest ? <small style={{ color: "#82969b" }}>错误编号：{error.digest}</small> : null}<button type="button" onClick={retry} style={{ width: "max-content", marginTop: 28, padding: "13px 18px", border: 0, borderRadius: 10, background: "#6ee7d8", color: "#061311", fontWeight: 700, cursor: "pointer" }}>重新加载</button></main></body></html>;
}
