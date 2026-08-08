import type { Metadata } from "next";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { VideoCardGrid } from "@/components/video-card-grid";
import { getVideoTags, resolveVideoTag, VideoTagFilter } from "@/components/video-tag-filter";
import { getVideoCollections, getVideos } from "@/modules/content/video-actions";

export const metadata: Metadata = { title: "私密视频" };
export const dynamic = "force-dynamic";

export default async function VideosPage({
  searchParams,
}: {
  searchParams: Promise<{ tag?: string | string[] }>;
}) {
  const [videos, collections, query] = await Promise.all([getVideos(), getVideoCollections(), searchParams]);
  const activeTag = resolveVideoTag(query.tag, getVideoTags(videos));
  const filteredVideos = activeTag ? videos.filter((video) => video.tags.includes(activeTag)) : null;
  const unclassified = videos.filter((video) => !video.collectionId);

  return (
    <OwnerSection active="videos" eyebrow="PRIVATE VIDEO LIBRARY" title="私密视频" description="按视频集与标签整理，只对你自己开放。">
      <div className="section-toolbar">
        <span>{videos.length} 段视频 · {collections.length} 个视频集</span>
        <div className="toolbar-actions">
          <Link className="button secondary" href="/owner/videos/collections/new">＋ 新建视频集</Link>
          <Link className="button primary" href="/owner/videos/upload">↑ 上传视频</Link>
        </div>
      </div>
      <VideoTagFilter videos={videos} activeTag={activeTag} pathname="/owner/videos" />
      {filteredVideos ? (
        <>
          <h2 className="subsection-title">#{activeTag} · {filteredVideos.length} 段视频</h2>
          <VideoCardGrid videos={filteredVideos} />
        </>
      ) : (
        <>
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
            <VideoCardGrid videos={unclassified} />
          ) : (
            <div className="empty-media">
              <span>▷</span>
              <h2>{videos.length ? "所有视频都已归集" : "还没有视频"}</h2>
              <p>{videos.length ? "可以通过上方标签查看全部视频，或进入视频集浏览。" : "先创建视频集，例如生活、工作，再上传视频。"}</p>
              {videos.length ? null : <Link className="button primary" href="/owner/videos/upload">上传第一个视频</Link>}
            </div>
          )}
        </>
      )}
    </OwnerSection>
  );
}
