import type { ReactNode } from "react";
import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { OwnerNav } from "./owner-nav";

export async function OwnerSection({ active, eyebrow, title, description, children }: { active: string; eyebrow: string; title: string; description: string; children: ReactNode }) {
  await verifySession();
  return <main id="main-content" className="owner-page" tabIndex={-1}><OwnerNav active={active}/><section className="owner-content"><nav className="mobile-owner-nav" aria-label="手机快捷导航"><Link href="/">← 网站首页</Link><Link href="/owner">⌂ 私人首页</Link></nav><header><div><span className="kicker">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div><span className="owner-status">● 已验证</span></header>{children}</section></main>;
}
