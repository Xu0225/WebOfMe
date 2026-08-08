import type { Metadata } from "next";
import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { OwnerNav } from "@/components/owner-nav";
import { getDashboardSummary } from "@/modules/content/dashboard-queries";
import { getOwnerProfile } from "@/modules/content/profile-queries";

export const metadata: Metadata = { title: "私人空间" };
export const dynamic = "force-dynamic";

export default async function OwnerPage() {
  await verifySession();
  const [summary, profile] = await Promise.all([getDashboardSummary(), getOwnerProfile()]);
  const cards = [
    { icon: "✎", label: "日记", count: summary.counts.diaries, href: "/owner/diary", action: "记录此刻" },
    { icon: "▧", label: "照片", count: summary.counts.photos, href: "/owner/gallery", action: "保存片段" },
    { icon: "◇", label: "项目", count: summary.counts.projects, href: "/owner/projects", action: "管理作品" },
    { icon: "✦", label: "公开知识", count: summary.counts.knowledge, href: "/owner/knowledge", action: "检查索引" },
  ];
  return <main className="owner-page"><OwnerNav active="dashboard"/><section className="owner-content"><header><div><span className="kicker">OWNER CONSOLE</span><h1>你好，{profile.displayName}。</h1><p>这里汇总你的记录、作品和公开知识状态。</p></div><span className="owner-status">● 已验证</span></header><div className="owner-cards dashboard-cards">{cards.map((card) => <article key={card.label}><span>{card.icon}</span><b>{card.count} {card.label}</b><p>{card.action}</p><Link href={card.href}>打开 →</Link></article>)}</div><div className="dashboard-grid"><section className="owner-panel recent-panel"><div><span className="kicker">RECENT JOURNAL</span><h2>最近日记</h2>{summary.recentDiaries.map((item) => <Link key={item.id} href={`/owner/diary/${item.id}`}><b>{item.title}</b><time>{item.recordedAt.toLocaleDateString("zh-CN")}</time></Link>)}{summary.recentDiaries.length === 0 ? <p>还没有日记。</p> : null}</div><Link href="/owner/diary/new">＋ 新建</Link></section><section className="owner-panel recent-panel"><div><span className="kicker">RECENT PROJECTS</span><h2>最近项目</h2>{summary.recentProjects.map((item) => <Link key={item.id} href={`/owner/projects/${item.id}`}><b>{item.title}</b><span>{item.status}</span></Link>)}{summary.recentProjects.length === 0 ? <p>还没有项目。</p> : null}</div><Link href="/owner/projects/new">＋ 新建</Link></section></div><section className="owner-panel system-panel"><div><h2>系统状态</h2><p>数据库、身份验证与本地媒体存储正常；AI {summary.aiConfigured ? "已配置" : "尚未配置"}。</p></div><span className="panel-signal">DATABASE / AUTH<br />ONLINE</span></section></section></main>;
}
