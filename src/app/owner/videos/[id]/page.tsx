import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerSection } from "@/components/owner-section";
import { VideoBackButton } from "@/components/video-back-button";
import { getVideo } from "@/modules/content/video-actions";

export const metadata: Metadata = { title: "观看视频" };
export const dynamic = "force-dynamic";

export default async function VideoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const video = await getVideo(id); if (!video) notFound();
  return <OwnerSection active="videos" eyebrow="PRIVATE VIDEO / WATCH" title={video.title} description="仅自己可见的视频内容。"><div className="video-player"><video controls playsInline preload="metadata" src={`/api/videos/${video.id}`}>你的浏览器不支持视频播放。</video></div><div className="video-watch-meta"><time>{(video.takenAt ?? video.createdAt).toLocaleString("zh-CN")}</time>{video.description ? <p>{video.description}</p> : null}{video.tags.length ? <div>{video.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div> : null}<footer><VideoBackButton /><Link className="button primary" href={`/owner/videos/${id}/edit`}>编辑信息</Link></footer></div></OwnerSection>;
}
