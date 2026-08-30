import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, PublicShell } from "@/components/public-shell";
import { searchPublicContent } from "@/modules/content/public-search";
import { siteName } from "@/lib/site-brand";

export const metadata: Metadata = { title: "搜索", description: `搜索 ${siteName} 的公开项目与相册。` };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const params = await searchParams;
  const rawQuery = typeof params.q === "string" ? params.q : "";
  const results = await searchPublicContent(rawQuery);
  const total = results.projects.length + results.albums.length;
  return <PublicShell>
    <PageIntro eyebrow="PUBLIC INDEX" title="搜索公开内容">从项目与相册中寻找已经明确公开的内容，私人记录不会出现在这里。</PageIntro>
    <form className="public-search-form" action="/search" role="search">
      <label htmlFor="public-search">搜索关键词</label>
      <div><input id="public-search" name="q" type="search" defaultValue={results.query} maxLength={80} placeholder="项目、技术、相册……" autoFocus /><button className="button primary" type="submit">搜索</button></div>
    </form>
    {!results.query ? <p className="empty-state public-empty">输入关键词开始搜索公开内容。</p> : <>
      <div className="search-result-summary"><span>{total} 个结果</span><small>“{results.query}”</small></div>
      {results.projects.length ? <section className="search-result-section"><h2>项目 <small>{results.projects.length}</small></h2><div className="search-result-list">{results.projects.map((project) => <Link href={`/projects/${project.slug}`} key={project.id}><span>PROJECT</span><h3>{project.title}</h3><p>{project.description}</p><small>{project.tags.join(" · ") || "查看项目"}</small></Link>)}</div></section> : null}
      {results.albums.length ? <section className="search-result-section"><h2>相册 <small>{results.albums.length}</small></h2><div className="search-result-list">{results.albums.map((album) => <Link href={`/gallery/${album.id}`} key={album.id}><span>ALBUM</span><h3>{album.title}</h3><p>{album.description || "一组公开的影像记录。"}</p><small>查看相册</small></Link>)}</div></section> : null}
      {!total ? <p className="empty-state public-empty">没有找到匹配的公开内容，试试更短或不同的关键词。</p> : null}
    </>}
  </PublicShell>;
}
