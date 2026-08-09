export type VideoSearchScope = "library" | "collection";

type SearchableVideo = {
  title: string;
  description: string | null;
  tags: string[];
};

export function normalizeVideoQuery(value: string | string[] | undefined) {
  const query = Array.isArray(value) ? value[0] : value;
  return query?.trim().slice(0, 100) ?? "";
}

export function videoMatchesQuery(video: SearchableVideo, query: string) {
  if (!query) return true;
  const keyword = query.toLocaleLowerCase("zh-CN");
  return [video.title, video.description ?? "", ...video.tags]
    .some((value) => value.toLocaleLowerCase("zh-CN").includes(keyword));
}
