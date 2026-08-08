import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerSection } from "@/components/owner-section";
import { MarkdownContent } from "@/components/markdown-content";
import { getDiaryEntry } from "@/modules/content/actions";

export const metadata: Metadata = { title: "阅读日记" };
export const dynamic = "force-dynamic";

export default async function DiaryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = await getDiaryEntry(id);
  if (!entry) notFound();
  const inTrash = entry.status === "trash" || Boolean(entry.deletedAt);
  const archived = entry.status === "archived";

  return <OwnerSection active="diary" eyebrow="PRIVATE JOURNAL / READ" title={entry.title} description={inTrash ? "这篇记录位于回收站。" : archived ? "这篇记录已归档。" : "仅自己可见的私人记录。"}>
    <article className="diary-reader">
      <header>
        <time dateTime={entry.recordedAt.toISOString()}>{entry.recordedAt.toLocaleString("zh-CN", { dateStyle: "full", timeStyle: "short" })}</time>
        <div>{entry.mood ? <span>{entry.mood}</span> : null}{entry.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
      </header>
      <MarkdownContent className="prose diary-prose">{entry.body}</MarkdownContent>
      <footer><Link href={`/owner/diary${inTrash ? "?status=trash" : archived ? "?status=archived" : ""}`}>← 返回日记列表</Link><Link className="button primary" href={`/owner/diary/${id}/edit`}>编辑日记</Link></footer>
    </article>
  </OwnerSection>;
}
