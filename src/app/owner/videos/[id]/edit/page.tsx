import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { OwnerSection } from "@/components/owner-section";
import { VideoBackButton } from "@/components/video-back-button";
import { VideoPosterPicker } from "@/components/video-poster-picker";
import { deleteVideo, getVideo, getVideoCollections, updateVideo } from "@/modules/content/video-actions";

export const metadata: Metadata = { title: "编辑视频" };
export const dynamic = "force-dynamic";

function localDateTime(value: Date | null) { if (!value) return ""; return new Date(value.getTime() - value.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); }

export default async function VideoEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const [video, collections] = await Promise.all([getVideo(id), getVideoCollections()]); if (!video) notFound();
  return <OwnerSection active="videos" eyebrow="PRIVATE VIDEO / EDIT" title="编辑视频" description="自由选择视频画面作为封面，并修改标题、说明与标签。"><VideoPosterPicker videoId={id} initialVersion={video.updatedAt.getTime()} /><form className="record-form video-details" action={updateVideo.bind(null, id)}><label htmlFor="title">标题</label><input id="title" name="title" defaultValue={video.title} required maxLength={160} /><label>归入视频集<select name="collectionId" defaultValue={video.collectionId ?? ""}><option value="">未归集视频</option>{collections.map((collection) => <option key={collection.id} value={collection.id}>{collection.title}</option>)}</select></label><label htmlFor="description">描述</label><textarea id="description" name="description" defaultValue={video.description ?? ""} rows={5} maxLength={2000} /><label htmlFor="tags">标签</label><input id="tags" name="tags" defaultValue={video.tags.join("，")} placeholder="旅行，生活，收藏" maxLength={1000} /><label>拍摄/收藏时间<input name="takenAt" type="datetime-local" defaultValue={localDateTime(video.takenAt)} /></label><div className="record-actions"><button className="button primary" type="submit">保存并进入视频集</button><ConfirmActionButton action={deleteVideo.bind(null, id)} message="删除后无法恢复，确定删除这段视频吗？">删除视频</ConfirmActionButton><VideoBackButton fallback={`/owner/videos/${id}`} /></div></form></OwnerSection>;
}
