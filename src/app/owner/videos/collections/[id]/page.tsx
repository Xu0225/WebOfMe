import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { OwnerSection } from "@/components/owner-section";
import { deleteVideoCollection, getCollectionVideos, getVideoCollection, updateVideoCollection } from "@/modules/content/video-actions";
import { VideoCover } from "@/components/video-cover";

export const metadata: Metadata = { title: "视频分类" };
export const dynamic = "force-dynamic";
export default async function VideoCollectionPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; const [collection, videos] = await Promise.all([getVideoCollection(id), getCollectionVideos(id)]); if (!collection) notFound(); return <OwnerSection active="videos" eyebrow="PRIVATE VIDEO / COLLECTION" title={collection.title} description={`${videos.length} 段视频 · 分类仅自己可见`}><form className="record-form compact-form" action={updateVideoCollection.bind(null, id)}><label>分类名称<input name="title" defaultValue={collection.title} required maxLength={160} /></label><label>分类说明<textarea name="description" defaultValue={collection.description ?? ""} rows={3} maxLength={2000} /></label><div className="record-actions"><button className="button primary" type="submit">保存分类</button><Link href="/owner/videos/upload">上传到此分类</Link></div></form>{videos.length ? <div className="video-grid">{videos.map((video) => <Link key={video.id} href={`/owner/videos/${video.id}`}><div className="video-card-art"><VideoCover src={`/api/videos/${video.id}`} title={video.title} /><span>▶</span><small>PRIVATE VIDEO</small></div><b>{video.title}</b><time>{(video.takenAt ?? video.createdAt).toLocaleDateString("zh-CN")}</time><p>{video.description || video.tags.map((tag) => `#${tag}`).join(" ") || "未添加描述"}</p></Link>)}</div> : <p className="empty-state">这个分类还没有视频，上传时选择它，或在视频编辑页归类。</p>}<form className="delete-panel"><div><b>删除分类</b><p>分类内视频会变成未分类，视频文件不会被删除。</p></div><ConfirmActionButton action={deleteVideoCollection.bind(null, id)} message="删除分类后，其中的视频会变为未分类。确定继续吗？">删除分类</ConfirmActionButton></form></OwnerSection>; }
