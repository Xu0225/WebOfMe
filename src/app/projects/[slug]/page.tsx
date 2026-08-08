import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/public-shell";
import { MarkdownContent } from "@/components/markdown-content";
import { getPublicProject } from "@/modules/content/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublicProject(slug);
  return project ? { title: project.title, description: project.shortDescription } : { title: "项目不存在" };
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await getPublicProject(slug);
  if (!project) notFound();
  return <PublicShell><article className="project-detail">
    <Link className="back-link" href="/projects">← 返回项目</Link>
    <header><span className="kicker">PROJECT / {project.featured ? "SELECTED" : "PUBLIC"}</span><h1>{project.title}</h1><p>{project.shortDescription}</p><div className="tags">{project.tags.map((tag) => <em key={tag}>{tag}</em>)}{project.featured ? <em>FEATURED</em> : null}</div>{project.repositoryUrl || project.demoUrl ? <div className="project-links">{project.demoUrl ? <a href={project.demoUrl} target="_blank" rel="noreferrer">查看演示 ↗</a> : null}{project.repositoryUrl ? <a href={project.repositoryUrl} target="_blank" rel="noreferrer">代码仓库 ↗</a> : null}</div> : null}</header>
    <div className={`project-hero-art${project.coverAssetId ? " has-cover" : ""}`}>{project.coverAssetId ? <Image src={`/api/media/${project.coverAssetId}`} alt={`${project.title} 封面`} width={1600} height={900} unoptimized priority /> : <strong>IDEA<br />× BUILD<br />× ITERATE</strong>}</div>
    <div className="article-grid"><aside><span>状态</span><b>公开展示</b><span>发布</span><b>{project.publishedAt?.toLocaleDateString("zh-CN") ?? "持续更新"}</b><span>编号</span><b>{project.slug}</b></aside>{project.body ? <MarkdownContent className="prose project-story">{project.body}</MarkdownContent> : <div className="prose"><p>项目内容正在整理中。</p></div>}</div>
  </article></PublicShell>;
}
