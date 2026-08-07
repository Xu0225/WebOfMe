import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, PublicShell } from "@/components/public-shell";
import { getPublicProjects } from "@/modules/content/queries";

export const metadata: Metadata = { title: "项目" };
export const dynamic = "force-dynamic";

export default async function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  const params = await searchParams;
  const selectedTag = typeof params.tag === "string" ? params.tag.slice(0, 60) : "";
  const projects = await getPublicProjects();
  const tags = [...new Set(projects.flatMap((project) => project.tags))].sort((left, right) => left.localeCompare(right, "zh-CN"));
  const visibleProjects = selectedTag ? projects.filter((project) => project.tags.includes(selectedTag)) : projects;
  return <PublicShell>
    <PageIntro eyebrow="ARCHIVE / PUBLIC" title="项目与实验">一些已经完成、仍在生长，或值得记录的构建。</PageIntro>
    <div className="filters" aria-label="按标签筛选项目"><span className="filter-label">{visibleProjects.length} 个项目</span><Link className={!selectedTag ? "active" : undefined} href="/projects">全部</Link>{tags.map((tag) => <Link className={selectedTag === tag ? "active" : undefined} href={`/projects?tag=${encodeURIComponent(tag)}`} key={tag}>{tag}</Link>)}</div>
    <div className="project-list">
      {visibleProjects.map((project, index) => <article key={project.id}>
        <span className="project-number">{String(index + 1).padStart(2, "0")}</span>
        <div><small>{project.featured ? "FEATURED" : "PROJECT"} · {project.publishedAt?.getFullYear() ?? "NOW"}</small><h2>{project.title}</h2><p>{project.shortDescription}</p></div>
        <div className="tags"><em>CASE STUDY</em>{project.featured ? <em>SELECTED</em> : null}</div>
        <Link href={`/projects/${project.slug}`} aria-label={`查看${project.title}`}>↗</Link>
      </article>)}
      {projects.length === 0 ? <p className="empty-state public-empty">还没有公开项目，内容正在整理中。</p> : null}
      {projects.length > 0 && visibleProjects.length === 0 ? <p className="empty-state public-empty">这个标签下还没有公开项目，试试其他标签。</p> : null}
    </div>
  </PublicShell>;
}
