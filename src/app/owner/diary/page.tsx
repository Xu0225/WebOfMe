import type { Metadata } from "next";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { getDiaryEntries } from "@/modules/content/actions";

export const metadata: Metadata = { title: "日记" };
export const dynamic = "force-dynamic";

type DiaryStatus = "active" | "archived" | "trash";

export default async function DiaryPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const params = await searchParams;
  const status: DiaryStatus = params.status === "archived" || params.status === "trash" ? params.status : "active";
  const entries = await getDiaryEntries({ query: params.q, status });
  const labels = { active: "日记", archived: "归档", trash: "回收站" };

  return <OwnerSection active="diary" eyebrow="PRIVATE JOURNAL" title={labels[status]} description="默认私密，适合长期记录和回看。">
    <div className="section-toolbar"><span>{entries.length} 篇记录</span><Link className="button primary" href="/owner/diary/new">＋ 新建日记</Link></div>
    <nav className="journal-tabs" aria-label="日记状态"><Link className={status === "active" ? "active" : ""} href="/owner/diary">进行中</Link><Link className={status === "archived" ? "active" : ""} href="/owner/diary?status=archived">归档</Link><Link className={status === "trash" ? "active" : ""} href="/owner/diary?status=trash">回收站</Link></nav>
    <div className="workspace-placeholder"><div className="workspace-list"><form className="journal-search"><input name="q" defaultValue={params.q ?? ""} placeholder="搜索日记…" /><input type="hidden" name="status" value={status} /><button aria-label="搜索">⌕</button></form>{entries.map((entry) => <Link className="diary-list-item" key={entry.id} href={`/owner/diary/${entry.id}`}><time>{entry.recordedAt.toLocaleDateString("zh-CN")}</time><b>{entry.title}</b><p>{entry.body.slice(0, 60) || "暂无正文"}</p><span>{entry.tags.length ? entry.tags.map((tag) => `#${tag}`).join(" ") : entry.mood ? `#${entry.mood}` : entry.status === "archived" ? "已归档" : "私密"}</span></Link>)}{entries.length === 0 ? <p className="empty-state">这里还没有记录。</p> : null}</div><div className="workspace-editor"><div className="editor-state">{status === "trash" ? "回收站内容不会出现在普通列表中" : "所有内容默认仅自己可见"}</div><h2>{entries[0]?.title ?? "保持记录"}</h2><p>{entries[0]?.body.slice(0, 300) ?? "从一个标题、一段话开始，留下只属于你的记录。"}</p></div></div>
  </OwnerSection>;
}
