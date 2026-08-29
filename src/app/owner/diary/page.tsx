import type { Metadata } from "next";
import Link from "next/link";
import { MarkdownContent } from "@/components/markdown-content";
import { OwnerSection } from "@/components/owner-section";
import { getDiaryEntries } from "@/modules/content/actions";

export const metadata: Metadata = { title: "日记" };
export const dynamic = "force-dynamic";

type DiaryStatus = "active" | "archived" | "trash";
type DiaryView = "list" | "timeline" | "calendar";
type DiaryEntry = Awaited<ReturnType<typeof getDiaryEntries>>[number];

function markdownSummary(markdown: string, limit: number) {
  const text = markdown
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-+*]|\d+\.)\s+/gm, "")
    .replace(/^\s*[-+*]\s+\[[ xX]\]\s+/gm, "")
    .replace(/^\s*(```|~~~).*$/gm, "")
    .replace(/[*_~`]+/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text ? `${text.slice(0, limit)}${text.length > limit ? "…" : ""}` : "暂无正文";
}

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
  return <div className="journal-timeline">{[...groups].map(([key, items]) => <section key={key}><header><time>{new Date(`${key}-01T00:00:00`).toLocaleDateString("zh-CN", { year: "numeric", month: "long" })}</time><span>{items.length} 篇</span></header><div>{items.map((entry) => <Link key={entry.id} href={`/owner/diary/${entry.id}`}><time>{String(entry.recordedAt.getDate()).padStart(2, "0")}</time><span><b>{entry.title}</b><small>{markdownSummary(entry.body, 90)}</small></span><em>{entry.mood || entry.tags[0] || "私密"}</em></Link>)}</div></section>)}</div>;
}

function Calendar({ entries, selectedMonth, filterQuery }: { entries: DiaryEntry[]; selectedMonth: string; filterQuery: string }) {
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
  const suffix = filterQuery ? `&${filterQuery}` : "";
  return <div className="journal-calendar"><header><Link aria-label="上个月" href={`/owner/diary?view=calendar&month=${previous}${suffix}`}>←</Link><div><b>{first.toLocaleDateString("zh-CN", { year: "numeric", month: "long" })}</b><span>{entries.filter((entry) => monthKey(entry.recordedAt) === selectedMonth).length} 篇记录</span></div><Link aria-label="下个月" href={`/owner/diary?view=calendar&month=${next}${suffix}`}>→</Link></header><div className="calendar-weekdays">{["一", "二", "三", "四", "五", "六", "日"].map((day) => <span key={day}>周{day}</span>)}</div><div className="calendar-grid">{cells.map((day, index) => <div className={day ? "" : "empty"} key={`${day ?? "empty"}-${index}`}>{day ? <><time>{day}</time>{(byDay.get(day) ?? []).slice(0, 3).map((entry) => <Link key={entry.id} href={`/owner/diary/${entry.id}`}>{entry.title}</Link>)}{(byDay.get(day)?.length ?? 0) > 3 ? <small>还有 {(byDay.get(day)?.length ?? 0) - 3} 篇</small> : null}</> : null}</div>)}</div></div>;
}

export default async function DiaryPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; view?: string; month?: string; tag?: string; mood?: string; selected?: string }> }) {
  const params = await searchParams;
  const status: DiaryStatus = params.status === "archived" || params.status === "trash" ? params.status : "active";
  const view: DiaryView = params.view === "timeline" || params.view === "calendar" ? params.view : "list";
  const currentMonth = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.month ?? "") ? params.month! : monthKey(new Date());
  const allEntries = await getDiaryEntries({ status });
  const query = params.q?.trim().toLocaleLowerCase("zh-CN") ?? "";
  const entries = allEntries.filter((entry) => (!query || entry.title.toLocaleLowerCase("zh-CN").includes(query) || entry.body.toLocaleLowerCase("zh-CN").includes(query) || entry.tags.some((tag) => tag.toLocaleLowerCase("zh-CN").includes(query)) || entry.mood?.toLocaleLowerCase("zh-CN").includes(query)) && (!params.tag || entry.tags.includes(params.tag)) && (!params.mood || entry.mood === params.mood));
  const tags = [...new Set(allEntries.flatMap((entry) => entry.tags))].sort((a, b) => a.localeCompare(b, "zh-CN"));
  const moods = [...new Set(allEntries.map((entry) => entry.mood).filter((mood): mood is string => Boolean(mood)))].sort((a, b) => a.localeCompare(b, "zh-CN"));
  const selectedEntry = entries.find((entry) => entry.id === params.selected) ?? entries[0];
  const labels = { active: "日记", archived: "归档", trash: "回收站" };
  function pageHref(nextView: DiaryView, nextStatus = status) { const queryParams = new URLSearchParams({ view: nextView }); if (nextStatus !== "active") queryParams.set("status", nextStatus); if (params.q) queryParams.set("q", params.q); if (params.tag) queryParams.set("tag", params.tag); if (params.mood) queryParams.set("mood", params.mood); return `/owner/diary?${queryParams}`; }
  function previewHref(id: string) { const queryParams = new URLSearchParams({ view: "list", selected: id }); if (status !== "active") queryParams.set("status", status); if (params.q) queryParams.set("q", params.q); if (params.tag) queryParams.set("tag", params.tag); if (params.mood) queryParams.set("mood", params.mood); return `/owner/diary?${queryParams}`; }
  const calendarFilters = new URLSearchParams(); if (status !== "active") calendarFilters.set("status", status); if (params.q) calendarFilters.set("q", params.q); if (params.tag) calendarFilters.set("tag", params.tag); if (params.mood) calendarFilters.set("mood", params.mood);

  return <OwnerSection active="diary" eyebrow="PRIVATE JOURNAL" title={labels[status]} description="默认私密，适合长期记录和回看。">
    <div className="section-toolbar"><span>{entries.length} 篇记录</span><Link className="button primary" href="/owner/diary/new">＋ 新建日记</Link></div>
    <div className="journal-navigation"><nav className="journal-tabs" aria-label="日记状态"><Link className={status === "active" ? "active" : ""} href={pageHref(view, "active")}>进行中</Link><Link className={status === "archived" ? "active" : ""} href={pageHref(view, "archived")}>归档</Link><Link className={status === "trash" ? "active" : ""} href={pageHref(view, "trash")}>回收站</Link></nav><nav className="journal-views" aria-label="日记视图"><Link className={view === "list" ? "active" : ""} href={pageHref("list")}>列表</Link><Link className={view === "timeline" ? "active" : ""} href={pageHref("timeline")}>时间线</Link><Link className={view === "calendar" ? "active" : ""} href={pageHref("calendar")}>日历</Link></nav></div>
    <form className="journal-filters"><input name="q" defaultValue={params.q ?? ""} placeholder="搜索标题、正文或标签…" /><select name="tag" defaultValue={params.tag ?? ""} aria-label="按标签筛选"><option value="">全部标签</option>{tags.map((tag) => <option key={tag} value={tag}>#{tag}</option>)}</select><select name="mood" defaultValue={params.mood ?? ""} aria-label="按心情筛选"><option value="">全部心情</option>{moods.map((mood) => <option key={mood} value={mood}>{mood}</option>)}</select><input type="hidden" name="status" value={status} /><input type="hidden" name="view" value={view} /><button type="submit">筛选</button><Link href={`/owner/diary?view=${view}${status === "active" ? "" : `&status=${status}`}`}>重置</Link></form>
    {view === "timeline" ? <Timeline entries={entries} /> : view === "calendar" ? <Calendar entries={entries} selectedMonth={currentMonth} filterQuery={calendarFilters.toString()} /> : <div className="workspace-placeholder"><div className="workspace-list">{entries.map((entry) => <Link className={entry.id === selectedEntry?.id ? "diary-list-item active" : "diary-list-item"} aria-current={entry.id === selectedEntry?.id ? "true" : undefined} scroll={false} key={entry.id} href={previewHref(entry.id)}><time>{entry.recordedAt.toLocaleDateString("zh-CN")}</time><b>{entry.title}</b><p>{markdownSummary(entry.body, 60)}</p><span>{entry.tags.length ? entry.tags.map((tag) => `#${tag}`).join(" ") : entry.mood ? `#${entry.mood}` : entry.status === "archived" ? "已归档" : "私密"}</span></Link>)}{entries.length === 0 ? <p className="empty-state">没有符合当前筛选条件的记录。</p> : null}</div><div className="workspace-editor"><div className="editor-state">{status === "trash" ? "回收站内容不会出现在普通列表中" : "所有内容默认仅自己可见"}</div><h2>{selectedEntry?.title ?? "保持记录"}</h2>{selectedEntry ? <><MarkdownContent className="diary-list-preview-prose">{selectedEntry.body}</MarkdownContent><footer className="diary-preview-actions"><Link href={`/owner/diary/${selectedEntry.id}`}>阅读完整日记 →</Link>{status !== "trash" ? <Link className="button primary" href={`/owner/diary/${selectedEntry.id}/edit`}>编辑</Link> : null}</footer></> : <p>从一个标题、一段话开始，留下只属于你的记录。</p>}</div></div>}
  </OwnerSection>;
}
