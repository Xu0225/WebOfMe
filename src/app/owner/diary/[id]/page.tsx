import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerSection } from "@/components/owner-section";
import { archiveDiary, deleteDiaryPermanently, getDiaryEntry, restoreDiary, trashDiary, unarchiveDiary, updateDiary } from "@/modules/content/actions";

export const metadata: Metadata = { title: "编辑日记" };
export const dynamic = "force-dynamic";

export default async function DiaryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = await getDiaryEntry(id);
  if (!entry) notFound();
  const inTrash = entry.status === "trash" || Boolean(entry.deletedAt);
  const archived = entry.status === "archived";

  return <OwnerSection active="diary" eyebrow="PRIVATE JOURNAL / EDIT" title="编辑日记" description={inTrash ? "这篇记录位于回收站，可以恢复或永久删除。" : "内容始终保留在私人权限范围内。"}>
    <form className="record-form" action={updateDiary.bind(null, id)}>
      <label htmlFor="title">标题</label><input id="title" name="title" defaultValue={entry.title} maxLength={160} required disabled={inTrash} />
      <label htmlFor="body">正文</label><textarea id="body" name="body" rows={18} defaultValue={entry.body} disabled={inTrash} />
      <label htmlFor="mood">心情（可选）</label><input id="mood" name="mood" defaultValue={entry.mood ?? ""} maxLength={32} disabled={inTrash} />
      <div className="record-actions">{inTrash ? <><button className="button primary" formAction={restoreDiary.bind(null, id)} type="submit">恢复日记</button><button className="danger-button" formAction={deleteDiaryPermanently.bind(null, id)} type="submit">永久删除</button></> : <><button className="button primary" type="submit">保存更改</button><button className="button secondary" formAction={(archived ? unarchiveDiary : archiveDiary).bind(null, id)} type="submit">{archived ? "取消归档" : "归档"}</button><button className="danger-button" formAction={trashDiary.bind(null, id)} type="submit">移入回收站</button></>}<Link href={`/owner/diary${inTrash ? "?status=trash" : archived ? "?status=archived" : ""}`}>返回列表</Link></div>
    </form>
  </OwnerSection>;
}
