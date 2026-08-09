import Link from "next/link";

export function VideoSearch({ pathname, query }: { pathname: string; query: string }) {
  return (
    <form className="video-search" action={pathname} method="get" role="search">
      <label htmlFor="video-search-query">搜索视频</label>
      <div>
        <input
          id="video-search-query"
          name="q"
          type="search"
          defaultValue={query}
          placeholder="输入标题、描述或标签关键词"
          autoComplete="off"
        />
        <button type="submit">搜索</button>
        {query ? <Link href={pathname}>清除</Link> : null}
      </div>
    </form>
  );
}
