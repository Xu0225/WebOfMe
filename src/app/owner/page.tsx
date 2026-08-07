import type { Metadata } from "next";
import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { OwnerNav } from "@/components/owner-nav";

export const metadata: Metadata = { title: "私人空间" };
export const dynamic = "force-dynamic";

export default async function OwnerPage() {
  const session = await verifySession();
  return <main className="owner-page"><OwnerNav active="dashboard"/><section className="owner-content"><header><div><span className="kicker">OWNER CONSOLE</span><h1>晚上好，{session.user.name || "徐"}。</h1><p>私人系统的第一版基础已经就绪。</p></div><span className="owner-status">● 已验证</span></header><div className="owner-cards"><article><span>✎</span><b>日记</b><p>记录此刻的想法</p><Link href="/owner/diary">打开 →</Link></article><article><span>▧</span><b>相册</b><p>保存新的片段</p><Link href="/owner/gallery">打开 →</Link></article><article><span>◇</span><b>项目</b><p>管理公开作品</p><Link href="/owner/projects">打开 →</Link></article></div><section className="owner-panel"><div><h2>下一步</h2><p>接下来将接入日记、照片、公开资料和知识库的真实数据操作。</p></div><span className="panel-signal">DATABASE / AUTH<br />ONLINE</span></section></section></main>;
}
