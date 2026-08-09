import Link from "next/link";
import { VideoCover } from "@/components/video-cover";
import type { VideoSearchScope } from "@/modules/content/video-filter";

export type VideoCardItem = {
  id: string;
  title: string;
  posterAssetId: string | null;
  takenAt: Date | null;
  createdAt: Date;
  description: string | null;
  tags: string[];
};

export function VideoCardGrid({
  videos,
  search,
}: {
  videos: VideoCardItem[];
  search?: { query: string; scope: VideoSearchScope };
}) {
  return (
    <div className="video-grid video-set-grid">
      {videos.map((video) => (
        <Link
          key={video.id}
          href={search
            ? { pathname: `/owner/videos/${video.id}`, query: { q: search.query, scope: search.scope } }
            : `/owner/videos/${video.id}`}
        >
          <div className="video-card-art">
            <VideoCover
              src={`/api/videos/${video.id}/poster`}
              title={video.title}
              hasPoster={Boolean(video.posterAssetId)}
            />
          </div>
          <b>{video.title}</b>
          <time>{(video.takenAt ?? video.createdAt).toLocaleDateString("zh-CN")}</time>
          <p>{video.description || video.tags.map((tag) => `#${tag}`).join(" ") || "未添加描述"}</p>
        </Link>
      ))}
    </div>
  );
}
