import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/public-shell";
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
  const paragraphs = project.body.split(/\n{2,}/).map((item) => item.trim()).filter(Boolean);

  return <PublicShell><article className="project-detail">
    <Link className="back-link" href="/projects">← 返回项目</Link>
    <header><span className="kicker">PROJECT / {project.featured ? "SELECTED" : "PUBLIC"}</span><h1>{project.title}</h1><p>{project.shortDescription}</p><div className="tags">{project.tags.map((tag) => <em key={tag}>{tag}</em>)}{project.featured ? <em>FEATURED</em> : null}</div>{project.repositoryUrl || project.demoUrl ? <div className="project-links">{project.demoUrl ? <a href={project.demoUrl} target="_blank" rel="noreferrer">查看演示 ↗</a> : null}{project.repositoryUrl ? <a href={project.repositoryUrl} target="_blank" rel="noreferrer">代码仓库 ↗</a> : null}</div> : null}</header>
    <div className="project-hero-art"><strong>IDEA<br />× BUILD<br />× ITERATE</strong></div>
    <div className="article-grid"><aside><span>状态</span><b>公开展示</b><span>发布</span><b>{project.publishedAt?.toLocaleDateString("zh-CN") ?? "持续更新"}</b><span>编号</span><b>{project.slug}</b></aside><div className="prose"><h2>项目记录</h2>{paragraphs.length ? paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>) : <p>项目内容正在整理中。</p>}</div></div>
  </article></PublicShell>;
}
