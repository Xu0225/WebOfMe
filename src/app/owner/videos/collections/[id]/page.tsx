import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerSection } from "@/components/owner-section";
import { VideoBackButton } from "@/components/video-back-button";
import { VideoCardGrid } from "@/components/video-card-grid";
import { getVideoTags, resolveVideoTag, VideoTagFilter } from "@/components/video-tag-filter";
import { getCollectionVideos, getVideoCollection } from "@/modules/content/video-actions";

export const metadata: Metadata = { title: "视频集" };
export const dynamic = "force-dynamic";

export default async function VideoCollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tag?: string | string[] }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [collection, videos] = await Promise.all([getVideoCollection(id), getCollectionVideos(id)]);
  if (!collection) notFound();
  const activeTag = resolveVideoTag(query.tag, getVideoTags(videos));
  const visibleVideos = activeTag ? videos.filter((video) => video.tags.includes(activeTag)) : videos;

  return (
    <OwnerSection active="videos" eyebrow="PRIVATE VIDEO / SET" title={collection.title} description={`${videos.length} 段视频 · ${collection.description || "仅自己可见的视频集"}`}>
      <div className="section-toolbar">
        <VideoBackButton fallback="/owner/videos" />
        <Link className="button secondary" href={`/owner/videos/collections/${id}/edit`}>管理视频集</Link>
      </div>
      <VideoTagFilter videos={videos} activeTag={activeTag} pathname={`/owner/videos/collections/${id}`} />
      {visibleVideos.length ? (
        <>
          {activeTag ? <h2 className="subsection-title">#{activeTag} · {visibleVideos.length} 段视频</h2> : null}
          <VideoCardGrid videos={visibleVideos} />
        </>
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
