import type { Metadata } from "next";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { VideoCover } from "@/components/video-cover";
import { getVideos } from "@/modules/content/video-actions";

export const metadata: Metadata = { title: "私密视频" };
export const dynamic = "force-dynamic";

export default async function VideosPage() {
  const videos = await getVideos();
  return <OwnerSection active="videos" eyebrow="PRIVATE VIDEO LIBRARY" title="私密视频" description="收藏、观看只属于你的生活片段；全部默认仅自己可见。"><div className="section-toolbar"><span>{videos.length} 段视频</span><Link className="button primary" href="/owner/videos/upload">＋ 上传视频</Link></div><div className="video-grid">{videos.map((video) => <Link key={video.id} href={`/owner/videos/${video.id}`}><div className="video-card-art"><VideoCover src={`/api/videos/${video.id}`} title={video.title} /><span>▶</span><small>PRIVATE VIDEO</small></div><b>{video.title}</b><time>{(video.takenAt ?? video.createdAt).toLocaleDateString("zh-CN")}</time><p>{video.description || video.tags.map((tag) => `#${tag}`).join(" ") || "未添加描述"}</p></Link>)}{videos.length === 0 ? <div className="empty-media"><span>▷</span><h2>还没有视频</h2><p>上传一段生活片段，从这里开始收藏。</p><Link className="button primary" href="/owner/videos/upload">上传第一个视频</Link></div> : null}</div></OwnerSection>;
}
