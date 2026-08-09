import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerSection } from "@/components/owner-section";
import { VideoBackButton } from "@/components/video-back-button";
import { VideoCardGrid } from "@/components/video-card-grid";
import { VideoSearch } from "@/components/video-search";
import { getCollectionVideos, getVideoCollection } from "@/modules/content/video-actions";
import { normalizeVideoQuery, videoMatchesQuery } from "@/modules/content/video-filter";

export const metadata: Metadata = { title: "视频集" };
export const dynamic = "force-dynamic";

export default async function VideoCollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const [{ id }, queryParams] = await Promise.all([params, searchParams]);
  const [collection, videos] = await Promise.all([getVideoCollection(id), getCollectionVideos(id)]);
  if (!collection) notFound();
  const query = normalizeVideoQuery(queryParams.q);
  const visibleVideos = query ? videos.filter((video) => videoMatchesQuery(video, query)) : videos;
  const pathname = `/owner/videos/collections/${id}`;

  return (
    <OwnerSection active="videos" eyebrow="PRIVATE VIDEO / SET" title={collection.title} description={`${videos.length} 段视频 · ${collection.description || "仅自己可见的视频集"}`}>
      <div className="section-toolbar">
        <VideoBackButton fallback="/owner/videos" />
        <Link className="button secondary" href={`${pathname}/edit`}>管理视频集</Link>
      </div>
      <VideoSearch pathname={pathname} query={query} />
      {visibleVideos.length ? (
        <>
          {query ? <h2 className="subsection-title">“{query}” · {visibleVideos.length} 段视频</h2> : null}
          <VideoCardGrid videos={visibleVideos} search={query ? { query, scope: "collection" } : undefined} />
        </>
      ) : query ? (
        <div className="empty-media search-empty">
          <span>⌕</span>
          <h2>视频集中没有匹配结果</h2>
          <p>没有在标题、描述或标签中找到“{query}”。</p>
          <Link className="button secondary" href={pathname}>清除搜索</Link>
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
