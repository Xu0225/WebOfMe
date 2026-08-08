import Link from "next/link";

type TaggedVideo = { tags: string[] };

export function getVideoTags(videos: TaggedVideo[]) {
  const counts = new Map<string, number>();
  for (const video of videos) {
    for (const tag of new Set(video.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts.entries()].sort(([left], [right]) => left.localeCompare(right, "zh-CN"));
}

export function resolveVideoTag(value: string | string[] | undefined, tags: [string, number][]) {
  const requested = Array.isArray(value) ? value[0] : value;
  return requested && tags.some(([tag]) => tag === requested) ? requested : null;
}

export function VideoTagFilter({
  videos,
  activeTag,
  pathname,
}: {
  videos: TaggedVideo[];
  activeTag: string | null;
  pathname: string;
}) {
  const tags = getVideoTags(videos);
  if (!tags.length) return null;

  return (
    <nav className="video-tag-filters filters" aria-label="按视频标签筛选">
      <span className="filter-label">标签筛选</span>
      <Link className={activeTag ? undefined : "active"} href={pathname} aria-current={activeTag ? undefined : "page"}>
        全部 <small>{videos.length}</small>
      </Link>
      {tags.map(([tag, count]) => (
        <Link
          key={tag}
          className={activeTag === tag ? "active" : undefined}
          href={{ pathname, query: { tag } }}
          aria-current={activeTag === tag ? "page" : undefined}
        >
          #{tag} <small>{count}</small>
        </Link>
      ))}
    </nav>
  );
}
