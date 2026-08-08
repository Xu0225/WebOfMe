import type { Metadata } from "next";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { VideoCover } from "@/components/video-cover";
import { getVideoCollections, getVideos } from "@/modules/content/video-actions";

export const metadata: Metadata = { title: "私密视频" };
export const dynamic = "force-dynamic";

export default async function VideosPage() {
  const [videos, collections] = await Promise.all([getVideos(), getVideoCollections()]);
  const unclassified = videos.filter((video) => !video.collectionId);

  return (
    <OwnerSection active="videos" eyebrow="PRIVATE VIDEO LIBRARY" title="私密视频" description="按生活、工作等主题整理，只对你自己开放。">
      <div className="section-toolbar">
        <span>{videos.length} 段视频 · {collections.length} 个视频集</span>
        <div className="toolbar-actions">
          <Link className="button secondary" href="/owner/videos/collections/new">＋ 新建视频集</Link>
          <Link className="button primary" href="/owner/videos/upload">↑ 上传视频</Link>
        </div>
      </div>
      {collections.length ? (
        <>
          <h2 className="subsection-title">视频集</h2>
          <div className="video-collection-grid">
            {collections.map((collection) => {
              const count = videos.filter((video) => video.collectionId === collection.id).length;
              return (
                <Link key={collection.id} href={`/owner/videos/collections/${collection.id}`}>
                  <span>▷</span>
                  <div>
                    <b>{collection.title}</b>
                    <p>{collection.description || "用于整理同一主题的视频"}</p>
                    <small>{count} 段视频</small>
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      ) : null}
      <h2 className="subsection-title">未归集视频</h2>
      {unclassified.length ? (
        <div className="video-grid">
          {unclassified.map((video) => (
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
          <h2>{videos.length ? "所有视频都已归集" : "还没有视频"}</h2>
          <p>{videos.length ? "可以新建视频集，或在编辑视频中调整归属。" : "先创建视频集，例如生活、工作，再上传视频。"}</p>
          {videos.length ? null : <Link className="button primary" href="/owner/videos/upload">上传第一个视频</Link>}
        </div>
      )}
    </OwnerSection>
  );
}
