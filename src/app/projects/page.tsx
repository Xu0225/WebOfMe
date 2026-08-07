import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, PublicShell } from "@/components/public-shell";
import { getPublicProjects } from "@/modules/content/queries";

export const metadata: Metadata = { title: "项目" };
export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = await getPublicProjects();
  return <PublicShell>
    <PageIntro eyebrow="ARCHIVE / PUBLIC" title="项目与实验">一些已经完成、仍在生长，或值得记录的构建。</PageIntro>
    <div className="filters"><span className="filter-label">{projects.length} 个公开项目</span></div>
    <div className="project-list">
      {projects.map((project, index) => <article key={project.id}>
        <span className="project-number">{String(index + 1).padStart(2, "0")}</span>
        <div><small>{project.featured ? "FEATURED" : "PROJECT"} · {project.publishedAt?.getFullYear() ?? "NOW"}</small><h2>{project.title}</h2><p>{project.shortDescription}</p></div>
        <div className="tags"><em>CASE STUDY</em>{project.featured ? <em>SELECTED</em> : null}</div>
        <Link href={`/projects/${project.slug}`} aria-label={`查看${project.title}`}>↗</Link>
      </article>)}
      {projects.length === 0 ? <p className="empty-state public-empty">还没有公开项目，内容正在整理中。</p> : null}
    </div>
  </PublicShell>;
}
