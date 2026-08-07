"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <main className="recovery-page shell"><span>RECOVERY / RUNTIME</span><h1>页面暂时没有准备好。</h1><p>可能是网络短暂中断或服务正在恢复。你可以重新加载当前内容；如果问题持续出现，请检查服务健康状态。</p>{error.digest ? <small>错误编号：{error.digest}</small> : null}<div><button className="button primary" type="button" onClick={retry}>重新尝试</button><Link className="button secondary" href="/">返回首页</Link></div></main>;
}
