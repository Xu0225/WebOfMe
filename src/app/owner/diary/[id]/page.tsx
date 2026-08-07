import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerSection } from "@/components/owner-section";
import { archiveDiary, deleteDiaryPermanently, getDiaryEntry, restoreDiary, trashDiary, unarchiveDiary, updateDiary } from "@/modules/content/actions";
import { ConfirmActionButton } from "@/components/confirm-action-button";

export const metadata: Metadata = { title: "编辑日记" };
export const dynamic = "force-dynamic";

function dateTimeValue(value: Date) {
  const offset = value.getTimezoneOffset() * 60_000;
  return new Date(value.getTime() - offset).toISOString().slice(0, 16);
}

export default async function DiaryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = await getDiaryEntry(id);
  if (!entry) notFound();
  const inTrash = entry.status === "trash" || Boolean(entry.deletedAt);
  const archived = entry.status === "archived";

  return <OwnerSection active="diary" eyebrow="PRIVATE JOURNAL / EDIT" title="编辑日记" description={inTrash ? "这篇记录位于回收站，可以恢复或永久删除。" : "内容始终保留在私人权限范围内。"}>
    <form className="record-form" action={updateDiary.bind(null, id)}>
      <label htmlFor="title">标题</label><input id="title" name="title" defaultValue={entry.title} maxLength={160} required disabled={inTrash} />
      <div className="field-grid"><label>记录时间<input name="recordedAt" type="datetime-local" defaultValue={dateTimeValue(entry.recordedAt)} disabled={inTrash} /></label><label>心情（可选）<input name="mood" defaultValue={entry.mood ?? ""} maxLength={32} disabled={inTrash} /></label></div>
      <label htmlFor="tags">标签</label><input id="tags" name="tags" defaultValue={entry.tags.join("，")} maxLength={1000} disabled={inTrash} />
      <label htmlFor="body">正文</label><textarea id="body" name="body" rows={18} defaultValue={entry.body} disabled={inTrash} />
      <div className="record-actions">{inTrash ? <><button className="button primary" formAction={restoreDiary.bind(null, id)} type="submit">恢复日记</button><ConfirmActionButton action={deleteDiaryPermanently.bind(null, id)} message="永久删除后无法恢复。确定删除这篇日记吗？">永久删除</ConfirmActionButton></> : <><button className="button primary" type="submit">保存更改</button><button className="button secondary" formAction={(archived ? unarchiveDiary : archiveDiary).bind(null, id)} type="submit">{archived ? "取消归档" : "归档"}</button><ConfirmActionButton action={trashDiary.bind(null, id)} message="将这篇日记移入回收站？">移入回收站</ConfirmActionButton></>}<Link href={`/owner/diary${inTrash ? "?status=trash" : archived ? "?status=archived" : ""}`}>返回列表</Link></div>
    </form>
  </OwnerSection>;
}
