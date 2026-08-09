import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerSection } from "@/components/owner-section";
import { VideoBackButton } from "@/components/video-back-button";
import { getVideoPlayback } from "@/modules/content/video-actions";
import type { VideoSearchScope } from "@/modules/content/video-filter";

export const metadata: Metadata = { title: "观看视频" };
export const dynamic = "force-dynamic";

function SequenceLink({
  direction,
  video,
  search,
}: {
  direction: "previous" | "next";
  video: { id: string; title: string } | null;
  search: { q: string; scope: VideoSearchScope } | null;
}) {
  const label = direction === "previous" ? "← 上一条" : "下一条 →";
  if (!video) {
    return <span className={`video-sequence-link ${direction} disabled`} aria-disabled="true">{label}<small>已经到头了</small></span>;
  }
  return (
    <Link
      className={`video-sequence-link ${direction}`}
      href={search
        ? { pathname: `/owner/videos/${video.id}`, query: search }
        : `/owner/videos/${video.id}`}
    >
      {label}<small>{video.title}</small>
    </Link>
  );
}

export default async function VideoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string | string[]; scope?: string | string[] }>;
}) {
  const [{ id }, queryParams] = await Promise.all([params, searchParams]);
  const rawScope = Array.isArray(queryParams.scope) ? queryParams.scope[0] : queryParams.scope;
  const scope: VideoSearchScope = rawScope === "library" ? "library" : "collection";
  const playback = await getVideoPlayback(id, {
    query: Array.isArray(queryParams.q) ? queryParams.q[0] : queryParams.q,
    scope,
  });
  if (!playback) notFound();
  const { video, previous, next, fallback, fallbackPath, navigationQuery } = playback;

  return (
    <OwnerSection active="videos" eyebrow="PRIVATE VIDEO / WATCH" title={video.title} description="仅自己可见的视频内容。">
      <div className="video-player">
        <video key={video.id} controls playsInline preload="metadata" poster={`/api/videos/${video.id}/poster`} src={`/api/videos/${video.id}`}>
          你的浏览器不支持视频播放。
        </video>
      </div>
      <nav className="video-sequence" aria-label="切换上一条或下一条视频">
        <SequenceLink direction="previous" video={previous} search={navigationQuery} />
        <SequenceLink direction="next" video={next} search={navigationQuery} />
      </nav>
      <div className="video-watch-meta">
        <time>{(video.takenAt ?? video.createdAt).toLocaleString("zh-CN")}</time>
        {video.description ? <p>{video.description}</p> : null}
        {video.tags.length ? (
          <div className="video-meta-tags">
            {video.tags.map((tag) => <Link key={tag} href={{ pathname: fallbackPath, query: { q: tag } }}>#{tag}</Link>)}
          </div>
        ) : null}
        <footer>
          <VideoBackButton fallback={fallback} />
          <Link className="button primary" href={`/owner/videos/${id}/edit`}>编辑信息</Link>
        </footer>
      </div>
    </OwnerSection>
  );
}
