import type { Metadata } from "next";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { getDiaryEntries } from "@/modules/content/actions";

export const metadata: Metadata = { title: "日记" };
export const dynamic = "force-dynamic";

type DiaryStatus = "active" | "archived" | "trash";
type DiaryView = "list" | "timeline" | "calendar";
type DiaryEntry = Awaited<ReturnType<typeof getDiaryEntries>>[number];

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function Timeline({ entries }: { entries: DiaryEntry[] }) {
  const groups = new Map<string, DiaryEntry[]>();
  for (const entry of entries) {
    const key = monthKey(entry.recordedAt);
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }
  if (!entries.length) return <p className="empty-state timeline-empty">时间线上还没有记录。</p>;
  return <div className="journal-timeline">{[...groups].map(([key, items]) => <section key={key}><header><time>{new Date(`${key}-01T00:00:00`).toLocaleDateString("zh-CN", { year: "numeric", month: "long" })}</time><span>{items.length} 篇</span></header><div>{items.map((entry) => <Link key={entry.id} href={`/owner/diary/${entry.id}`}><time>{String(entry.recordedAt.getDate()).padStart(2, "0")}</time><span><b>{entry.title}</b><small>{entry.body.slice(0, 90) || "暂无正文"}</small></span><em>{entry.mood || entry.tags[0] || "私密"}</em></Link>)}</div></section>)}</div>;
}

function Calendar({ entries, selectedMonth, status }: { entries: DiaryEntry[]; selectedMonth: string; status: DiaryStatus }) {
  const [year, month] = selectedMonth.split("-").map(Number);
  const first = new Date(year, month - 1, 1);
  const days = new Date(year, month, 0).getDate();
  const leading = (first.getDay() + 6) % 7;
  const previous = monthKey(new Date(year, month - 2, 1));
  const next = monthKey(new Date(year, month, 1));
  const byDay = new Map<number, DiaryEntry[]>();
  for (const entry of entries) if (monthKey(entry.recordedAt) === selectedMonth) byDay.set(entry.recordedAt.getDate(), [...(byDay.get(entry.recordedAt.getDate()) ?? []), entry]);
  const cells: Array<number | null> = [...Array.from({ length: leading }, () => null), ...Array.from({ length: days }, (_, index) => index + 1)];
  while (cells.length % 7) cells.push(null);
  const suffix = status === "active" ? "" : `&status=${status}`;
  return <div className="journal-calendar"><header><Link aria-label="上个月" href={`/owner/diary?view=calendar&month=${previous}${suffix}`}>←</Link><div><b>{first.toLocaleDateString("zh-CN", { year: "numeric", month: "long" })}</b><span>{entries.filter((entry) => monthKey(entry.recordedAt) === selectedMonth).length} 篇记录</span></div><Link aria-label="下个月" href={`/owner/diary?view=calendar&month=${next}${suffix}`}>→</Link></header><div className="calendar-weekdays">{["一", "二", "三", "四", "五", "六", "日"].map((day) => <span key={day}>周{day}</span>)}</div><div className="calendar-grid">{cells.map((day, index) => <div className={day ? "" : "empty"} key={`${day ?? "empty"}-${index}`}>{day ? <><time>{day}</time>{(byDay.get(day) ?? []).slice(0, 3).map((entry) => <Link key={entry.id} href={`/owner/diary/${entry.id}`}>{entry.title}</Link>)}{(byDay.get(day)?.length ?? 0) > 3 ? <small>还有 {(byDay.get(day)?.length ?? 0) - 3} 篇</small> : null}</> : null}</div>)}</div></div>;
}

export default async function DiaryPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; view?: string; month?: string }> }) {
  const params = await searchParams;
  const status: DiaryStatus = params.status === "archived" || params.status === "trash" ? params.status : "active";
  const view: DiaryView = params.view === "timeline" || params.view === "calendar" ? params.view : "list";
  const currentMonth = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.month ?? "") ? params.month! : monthKey(new Date());
  const entries = await getDiaryEntries({ query: params.q, status });
  const labels = { active: "日记", archived: "归档", trash: "回收站" };
  const viewHref = (nextView: DiaryView) => `/owner/diary?view=${nextView}${status === "active" ? "" : `&status=${status}`}`;

  return <OwnerSection active="diary" eyebrow="PRIVATE JOURNAL" title={labels[status]} description="默认私密，适合长期记录和回看。">
    <div className="section-toolbar"><span>{entries.length} 篇记录</span><Link className="button primary" href="/owner/diary/new">＋ 新建日记</Link></div>
    <div className="journal-navigation"><nav className="journal-tabs" aria-label="日记状态"><Link className={status === "active" ? "active" : ""} href={`/owner/diary?view=${view}`}>进行中</Link><Link className={status === "archived" ? "active" : ""} href={`/owner/diary?view=${view}&status=archived`}>归档</Link><Link className={status === "trash" ? "active" : ""} href={`/owner/diary?view=${view}&status=trash`}>回收站</Link></nav><nav className="journal-views" aria-label="日记视图"><Link className={view === "list" ? "active" : ""} href={viewHref("list")}>列表</Link><Link className={view === "timeline" ? "active" : ""} href={viewHref("timeline")}>时间线</Link><Link className={view === "calendar" ? "active" : ""} href={viewHref("calendar")}>日历</Link></nav></div>
    {view === "timeline" ? <Timeline entries={entries} /> : view === "calendar" ? <Calendar entries={entries} selectedMonth={currentMonth} status={status} /> : <div className="workspace-placeholder"><div className="workspace-list"><form className="journal-search"><input name="q" defaultValue={params.q ?? ""} placeholder="搜索日记…" /><input type="hidden" name="status" value={status} /><input type="hidden" name="view" value="list" /><button aria-label="搜索">⌕</button></form>{entries.map((entry) => <Link className="diary-list-item" key={entry.id} href={`/owner/diary/${entry.id}`}><time>{entry.recordedAt.toLocaleDateString("zh-CN")}</time><b>{entry.title}</b><p>{entry.body.slice(0, 60) || "暂无正文"}</p><span>{entry.tags.length ? entry.tags.map((tag) => `#${tag}`).join(" ") : entry.mood ? `#${entry.mood}` : entry.status === "archived" ? "已归档" : "私密"}</span></Link>)}{entries.length === 0 ? <p className="empty-state">这里还没有记录。</p> : null}</div><div className="workspace-editor"><div className="editor-state">{status === "trash" ? "回收站内容不会出现在普通列表中" : "所有内容默认仅自己可见"}</div><h2>{entries[0]?.title ?? "保持记录"}</h2><p>{entries[0]?.body.slice(0, 300) ?? "从一个标题、一段话开始，留下只属于你的记录。"}</p></div></div>}
  </OwnerSection>;
}
