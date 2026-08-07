import type { Metadata } from "next";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { createProject } from "@/modules/content/actions";

export const metadata: Metadata = { title: "新建项目" };
export const dynamic = "force-dynamic";

export default function NewProjectPage() { return <OwnerSection active="projects" eyebrow="PROJECT WORKSPACE / NEW" title="创建项目" description="新项目默认为草稿，不会出现在公开页面或 AI 知识库。"><form className="record-form" action={createProject}><label htmlFor="title">项目名称</label><input id="title" name="title" required maxLength={160}/><label htmlFor="slug">英文 slug</label><input id="slug" name="slug" required pattern="[a-z0-9-]+" placeholder="my-project"/><label htmlFor="shortDescription">短描述</label><input id="shortDescription" name="shortDescription" required maxLength={500}/><label htmlFor="tags">技术标签</label><input id="tags" name="tags" maxLength={1000} placeholder="Next.js，PostgreSQL，AI"/><div className="field-grid"><label>代码仓库<input name="repositoryUrl" type="url" placeholder="https://github.com/…" /></label><label>演示地址<input name="demoUrl" type="url" placeholder="https://…" /></label></div><label htmlFor="body">项目正文</label><textarea id="body" name="body" rows={14} placeholder="背景、挑战、方法和结果…"/><div className="record-actions"><button className="button primary" type="submit">保存草稿</button><Link href="/owner/projects">取消</Link></div></form></OwnerSection>; }
