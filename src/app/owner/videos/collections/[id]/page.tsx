import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerSection } from "@/components/owner-section";
import { VideoBackButton } from "@/components/video-back-button";
import { VideoCover } from "@/components/video-cover";
import { getCollectionVideos, getVideoCollection } from "@/modules/content/video-actions";

export const metadata: Metadata = { title: "视频集" };
export const dynamic = "force-dynamic";

export default async function VideoCollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [collection, videos] = await Promise.all([getVideoCollection(id), getCollectionVideos(id)]);
  if (!collection) notFound();

  return (
    <OwnerSection active="videos" eyebrow="PRIVATE VIDEO / SET" title={collection.title} description={`${videos.length} 段视频 · ${collection.description || "仅自己可见的视频集"}`}>
      <div className="section-toolbar">
        <VideoBackButton />
        <Link className="button secondary" href={`/owner/videos/collections/${id}/edit`}>管理视频集</Link>
      </div>
      {videos.length ? (
        <div className="video-grid video-set-grid">
          {videos.map((video) => (
            <Link key={video.id} href={`/owner/videos/${video.id}`}>
              <div className="video-card-art">
                <VideoCover src={`/api/videos/${video.id}/poster`} title={video.title} hasPoster={Boolean(video.posterAssetId)} />
              </div>
              <b>{video.title}</b>
              <time>{(video.takenAt ?? video.createdAt).toLocaleDateString("zh-CN")}</time>
              <p>{video.description || video.tags.map((tag) => `#${tag}`).join(" ") || "未添加描述"}</p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-media">
          <span>▷</span>
          <h2>视频集还是空的</h2>
          <p>上传或编辑视频时，将它归入“{collection.title}”。</p>
          <Link className="button primary" href="/owner/videos/upload">上传视频</Link>
        </div>
      )}
    </OwnerSection>
  );
}
