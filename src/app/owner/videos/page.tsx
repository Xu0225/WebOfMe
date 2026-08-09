import type { Metadata } from "next";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { VideoCardGrid } from "@/components/video-card-grid";
import { VideoSearch } from "@/components/video-search";
import { getVideoCollections, getVideos } from "@/modules/content/video-actions";
import { normalizeVideoQuery, videoMatchesQuery } from "@/modules/content/video-filter";

export const metadata: Metadata = { title: "私密视频" };
export const dynamic = "force-dynamic";

export default async function VideosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const [videos, collections, params] = await Promise.all([getVideos(), getVideoCollections(), searchParams]);
  const query = normalizeVideoQuery(params.q);
  const filteredVideos = query ? videos.filter((video) => videoMatchesQuery(video, query)) : null;
  const unclassified = videos.filter((video) => !video.collectionId);

  return (
    <OwnerSection active="videos" eyebrow="PRIVATE VIDEO LIBRARY" title="私密视频" description="按视频集整理，也可以通过关键词快速查找。">
      <div className="section-toolbar">
        <span>{videos.length} 段视频 · {collections.length} 个视频集</span>
        <div className="toolbar-actions">
          <Link className="button secondary" href="/owner/videos/collections/new">＋ 新建视频集</Link>
          <Link className="button primary" href="/owner/videos/upload">↑ 上传视频</Link>
        </div>
      </div>
      <VideoSearch pathname="/owner/videos" query={query} />
      {filteredVideos ? (
        filteredVideos.length ? (
          <>
            <h2 className="subsection-title">“{query}” · {filteredVideos.length} 段视频</h2>
            <VideoCardGrid videos={filteredVideos} search={{ query, scope: "library" }} />
          </>
        ) : (
          <div className="empty-media search-empty">
            <span>⌕</span>
            <h2>没有匹配的视频</h2>
            <p>没有在标题、描述或标签中找到“{query}”。</p>
            <Link className="button secondary" href="/owner/videos">清除搜索</Link>
          </div>
        )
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
              <p>{videos.length ? "可以使用上方搜索框查找全部视频，或进入视频集浏览。" : "先创建视频集，例如生活、工作，再上传视频。"}</p>
              {videos.length ? null : <Link className="button primary" href="/owner/videos/upload">上传第一个视频</Link>}
            </div>
          )}
        </>
      )}
    </OwnerSection>
  );
}
