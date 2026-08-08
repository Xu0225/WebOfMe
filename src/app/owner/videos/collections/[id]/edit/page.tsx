import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { OwnerSection } from "@/components/owner-section";
import { VideoBackButton } from "@/components/video-back-button";
import { deleteVideoCollection, getVideoCollection, updateVideoCollection } from "@/modules/content/video-actions";

export const metadata: Metadata = { title: "管理视频集" };
export default async function VideoSetEditPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; const collection = await getVideoCollection(id); if (!collection) notFound(); return <OwnerSection active="videos" eyebrow="PRIVATE VIDEO / SET SETTINGS" title="管理视频集" description="修改视频集名称与说明，或删除视频集。"><form className="record-form" action={updateVideoCollection.bind(null, id)}><label>视频集名称<input name="title" defaultValue={collection.title} required maxLength={160} /></label><label>视频集说明<textarea name="description" defaultValue={collection.description ?? ""} rows={4} maxLength={2000} /></label><div className="record-actions"><button className="button primary" type="submit">保存设置</button><VideoBackButton fallback={`/owner/videos/collections/${id}`} /></div></form><form className="delete-panel"><div><b>删除视频集</b><p>其中的视频会变为未归集，视频文件不会删除。</p></div><ConfirmActionButton action={deleteVideoCollection.bind(null, id)} message="删除视频集后，其中的视频会变为未归集。确定继续吗？">删除视频集</ConfirmActionButton></form></OwnerSection>; }
