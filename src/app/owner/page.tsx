import type { Metadata } from "next";
import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { OwnerNav } from "@/components/owner-nav";
import { getDashboardSummary } from "@/modules/content/dashboard-queries";
import { getOwnerProfile } from "@/modules/content/profile-queries";

export const metadata: Metadata = { title: "私人空间" };
export const dynamic = "force-dynamic";

const shortcutGroups = [
  {
    label: "日常浏览",
    adult: false,
    links: [
      { name: "YouTube", domain: "youtube.com", description: "视频、音乐与灵感", href: "https://www.youtube.com/", icon: "YT" },
      { name: "哔哩哔哩", domain: "bilibili.com", description: "中文视频与社区", href: "https://www.bilibili.com/", icon: "BL" },
      { name: "Wikipedia", domain: "wikipedia.org", description: "快速查阅知识", href: "https://www.wikipedia.org/", icon: "WK" },
      { name: "Reddit", domain: "reddit.com", description: "兴趣社区与讨论", href: "https://www.reddit.com/", icon: "RD" },
    ],
  },
  {
    label: "创作与开发",
    adult: false,
    links: [
      { name: "ChatGPT", domain: "chatgpt.com", description: "思考、写作与创作", href: "https://chatgpt.com/", icon: "AI" },
      { name: "GitHub", domain: "github.com", description: "代码、项目与协作", href: "https://github.com/", icon: "GH" },
      { name: "Google", domain: "google.com", description: "搜索与信息入口", href: "https://www.google.com/", icon: "G" },
    ],
  },
  {
    label: "仅限成人",
    adult: true,
    links: [
      { name: "Pornhub", domain: "pornhub.com", description: "成人内容 · 18+", href: "https://www.pornhub.com/", icon: "18" },
      { name: "91Porn", domain: "91porn.com", description: "成人内容 · 18+", href: "https://91porn.com/", icon: "18" },
    ],
  },
] as const;

export default async function OwnerPage() {
  await verifySession();
  const [summary, profile] = await Promise.all([getDashboardSummary(), getOwnerProfile()]);
  const cards = [
    { icon: "✎", label: "日记", count: summary.counts.diaries, href: "/owner/diary", action: "记录此刻" },
    { icon: "▧", label: "照片", count: summary.counts.photos, href: "/owner/gallery", action: "保存片段" },
    { icon: "◇", label: "项目", count: summary.counts.projects, href: "/owner/projects", action: "管理作品" },
    { icon: "✦", label: "公开知识", count: summary.counts.knowledge, href: "/owner/knowledge", action: "检查索引" },
  ];
  return (
    <main className="owner-page">
      <OwnerNav active="dashboard" />
      <section id="main-content" className="owner-content" tabIndex={-1}>
        <header>
          <div><span className="kicker">OWNER CONSOLE</span><h1>你好，{profile.displayName}。</h1><p>这里汇总你的记录、作品和公开知识状态。</p></div>
          <span className="owner-status">● 已验证</span>
        </header>
        <div className="owner-cards dashboard-cards">
          {cards.map((card) => <article key={card.label}><span>{card.icon}</span><b>{card.count} {card.label}</b><p>{card.action}</p><Link href={card.href}>打开 →</Link></article>)}
        </div>

        <div className="dashboard-grid">
          <section className="owner-panel recent-panel"><div><span className="kicker">RECENT JOURNAL</span><h2>最近日记</h2>{summary.recentDiaries.map((item) => <Link key={item.id} href={`/owner/diary/${item.id}`}><b>{item.title}</b><time>{item.recordedAt.toLocaleDateString("zh-CN")}</time></Link>)}{summary.recentDiaries.length === 0 ? <p>还没有日记。</p> : null}</div><Link href="/owner/diary/new">＋ 新建</Link></section>
          <section className="owner-panel recent-panel"><div><span className="kicker">RECENT PROJECTS</span><h2>最近项目</h2>{summary.recentProjects.map((item) => <Link key={item.id} href={`/owner/projects/${item.id}`}><b>{item.title}</b><span>{item.status}</span></Link>)}{summary.recentProjects.length === 0 ? <p>还没有项目。</p> : null}</div><Link href="/owner/projects/new">＋ 新建</Link></section>
        </div>
        <section className="owner-panel system-panel"><div><h2>系统状态</h2><p>数据库、身份验证与本地媒体存储正常；AI {summary.aiConfigured ? "已配置" : "尚未配置"}。</p></div><span className="panel-signal">DATABASE / AUTH<br />ONLINE</span></section>

        <section className="shortcut-panel" aria-labelledby="shortcut-title">
          <header>
            <div><span className="kicker">QUICK LINKS</span><h2 id="shortcut-title">网站捷径</h2></div>
            <span>外链将在新标签页打开 ↗</span>
          </header>
          <div className="shortcut-groups">
            {shortcutGroups.map((group) => (
              <section className={group.adult ? "shortcut-group adult" : "shortcut-group"} key={group.label}>
                <h3>{group.label}{group.adult ? <small>18+</small> : null}</h3>
                <div className="shortcut-links">
                  {group.links.map((item) => (
                    <a href={item.href} target="_blank" rel="noopener noreferrer" key={item.href} aria-label={`${item.name}（新标签页打开）`}>
                      <span className="shortcut-icon" aria-hidden="true">{item.icon}</span>
                      <span className="shortcut-copy"><b>{item.name}</b><small>{item.description}</small></span>
                      <span className="shortcut-domain">{item.domain}</span>
                      <span className="shortcut-arrow" aria-hidden="true">↗</span>
                    </a>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
