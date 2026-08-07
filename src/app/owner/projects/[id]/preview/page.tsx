import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarkdownContent } from "@/components/markdown-content";
import { PublicShell } from "@/components/public-shell";
import { getProject } from "@/modules/content/actions";

export const metadata: Metadata = { title: "项目发布预览", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ProjectPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const project = await getProject((await params).id);
  if (!project) notFound();
  return <PublicShell><article className="project-detail preview-mode"><Link className="back-link" href={`/owner/projects/${project.id}`}>← 返回编辑</Link><div className="preview-banner">仅所有者可见的发布预览 · 当前状态：{project.status} / {project.visibility}</div><header><span className="kicker">PROJECT / PREVIEW</span><h1>{project.title}</h1><p>{project.shortDescription}</p><div className="tags">{project.tags.map((tag) => <em key={tag}>{tag}</em>)}</div></header><div className={`project-hero-art${project.coverAssetId ? " has-cover" : ""}`}>{project.coverAssetId ? <Image src={`/api/media/${project.coverAssetId}`} alt={`${project.title} 封面`} width={1600} height={900} unoptimized priority /> : <strong>IDEA<br />× BUILD<br />× ITERATE</strong>}</div><div className="article-grid"><aside><span>状态</span><b>预览</b><span>编号</span><b>{project.slug}</b></aside>{project.body ? <MarkdownContent>{project.body}</MarkdownContent> : <div className="prose"><p>项目内容正在整理中。</p></div>}</div></article></PublicShell>;
}
