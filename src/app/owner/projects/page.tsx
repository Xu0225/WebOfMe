import type { Metadata } from "next";
import { OwnerSection } from "@/components/owner-section";
import Link from "next/link";
import { getProjects } from "@/modules/content/actions";

export const metadata: Metadata = { title: "项目管理" };
export const dynamic = "force-dynamic";

export default async function OwnerProjectsPage() { const projects = await getProjects(); return <OwnerSection active="projects" eyebrow="PROJECT WORKSPACE" title="项目管理" description="维护公开展示内容，并把私人项目笔记留在内部。"><div className="section-toolbar"><span>{projects.length} 个项目</span><Link className="button primary" href="/owner/projects/new">＋ 创建项目</Link></div><div className="manage-list">{projects.map((project)=><article key={project.id}><span className="kicker">{project.status.toUpperCase()} · {project.visibility.toUpperCase()}</span><h2>{project.title}</h2><p>{project.shortDescription}</p><Link href={`/owner/projects/${project.id}`}>编辑项目 →</Link></article>)}{projects.length===0?<p className="empty-state">还没有项目，先创建一个草稿吧。</p>:null}</div></OwnerSection>; }
