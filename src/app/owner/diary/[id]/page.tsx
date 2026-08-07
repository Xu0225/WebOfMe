import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerSection } from "@/components/owner-section";
import { archiveDiary, deleteDiaryPermanently, getDiaryEntry, getDiaryRevisions, restoreDiary, restoreDiaryRevision, trashDiary, unarchiveDiary, updateDiary } from "@/modules/content/actions";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { DiaryEditor } from "@/components/diary-editor";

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
  const revisions = await getDiaryRevisions(id);
  const inTrash = entry.status === "trash" || Boolean(entry.deletedAt);
  const archived = entry.status === "archived";

  return <OwnerSection active="diary" eyebrow="PRIVATE JOURNAL / EDIT" title="编辑日记" description={inTrash ? "这篇记录位于回收站，可以恢复或永久删除。" : "内容始终保留在私人权限范围内。"}>
    <form className="record-form diary-record-form" action={updateDiary.bind(null, id)}>
      <DiaryEditor key={entry.updatedAt.toISOString()} entryId={id} disabled={inTrash} initial={{ title: entry.title, recordedAt: dateTimeValue(entry.recordedAt), mood: entry.mood ?? "", tags: entry.tags.join("，"), body: entry.body }} />
      <div className="record-actions">{inTrash ? <><button className="button primary" formAction={restoreDiary.bind(null, id)} type="submit">恢复日记</button><ConfirmActionButton action={deleteDiaryPermanently.bind(null, id)} message="永久删除后无法恢复。确定删除这篇日记吗？">永久删除</ConfirmActionButton></> : <><button className="button primary" type="submit">保存更改</button><button className="button secondary" formAction={(archived ? unarchiveDiary : archiveDiary).bind(null, id)} type="submit">{archived ? "取消归档" : "归档"}</button><ConfirmActionButton action={trashDiary.bind(null, id)} message="将这篇日记移入回收站？">移入回收站</ConfirmActionButton></>}<Link href={`/owner/diary${inTrash ? "?status=trash" : archived ? "?status=archived" : ""}`}>返回列表</Link></div>
    </form>
    <section className="diary-history" aria-labelledby="diary-history-title"><header><div><span className="kicker">REVISION HISTORY</span><h2 id="diary-history-title">历史版本</h2></div><small>最多显示最近 30 个版本</small></header>{revisions.length ? <div>{revisions.map((revision) => { const restoreAction = restoreDiaryRevision.bind(null, id, revision.id); return <article key={revision.id}><div><time>{revision.createdAt.toLocaleString("zh-CN")}</time><em>{revision.reason === "autosave" ? "自动保存" : revision.reason === "restore" ? "恢复前" : "手动保存"}</em></div><b>{revision.title}</b><p>{revision.body.slice(0, 140) || "此版本没有正文"}</p><small>{revision.tags.map((tag) => `#${tag}`).join(" ") || revision.mood || "无标签"}</small>{!inTrash ? <form className="history-restore-form" action={restoreAction}><ConfirmActionButton action={restoreAction} message={`恢复到 ${revision.createdAt.toLocaleString("zh-CN")} 的版本？当前内容也会先保存为历史版本。`} className="history-restore">恢复此版本</ConfirmActionButton></form> : null}</article>; })}</div> : <p className="empty-state">继续编辑后，这里会保留可恢复的历史版本。</p>}</section>
  </OwnerSection>;
}
