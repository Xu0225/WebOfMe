import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerSection } from "@/components/owner-section";
import { getProject, updateProject } from "@/modules/content/actions";
import { deleteProject } from "@/modules/content/actions";
import { ConfirmActionButton } from "@/components/confirm-action-button";

export const metadata: Metadata = { title: "编辑项目" };
export const dynamic = "force-dynamic";

export default async function ProjectEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();
  const save = updateProject.bind(null, id);

  return <OwnerSection active="projects" eyebrow="PROJECT WORKSPACE / EDIT" title="编辑项目" description="保存时会同步公开页面与 AI 知识范围；撤回后对应知识片段会立即移除。">
    <form className="record-form" action={save}>
      <label htmlFor="title">项目名称</label>
      <input id="title" name="title" defaultValue={project.title} required maxLength={160} />
      <label htmlFor="slug">英文 slug</label>
      <input id="slug" name="slug" defaultValue={project.slug} required pattern="[a-z0-9-]+" />
      <label htmlFor="shortDescription">短描述</label>
      <input id="shortDescription" name="shortDescription" defaultValue={project.shortDescription} required maxLength={500} />
      <label htmlFor="tags">技术标签</label>
      <input id="tags" name="tags" defaultValue={project.tags.join("，")} maxLength={1000} />
      <div className="field-grid"><label>代码仓库<input name="repositoryUrl" type="url" defaultValue={project.repositoryUrl ?? ""} /></label><label>演示地址<input name="demoUrl" type="url" defaultValue={project.demoUrl ?? ""} /></label></div>
      <label htmlFor="body">项目正文</label>
      <textarea id="body" name="body" rows={14} defaultValue={project.body} />

      <fieldset className="publishing-panel">
        <legend>发布设置</legend>
        <div className="field-grid">
          <label>状态<select name="status" defaultValue={project.status}><option value="draft">草稿</option><option value="published">已发布</option><option value="archived">已归档</option></select></label>
          <label>可见性<select name="visibility" defaultValue={project.visibility === "shared" ? "private" : project.visibility}><option value="draft">不公开</option><option value="private">仅自己</option><option value="public">公开</option></select></label>
          <label>AI 范围<select name="aiScope" defaultValue={project.aiScope === "public" ? "public" : "none"}><option value="none">不进入知识库</option><option value="public">允许公开 AI 使用</option></select></label>
          <label>排序<input name="sortOrder" type="number" min="0" max="9999" defaultValue={project.sortOrder} /></label>
        </div>
        <label className="checkbox-field"><input name="featured" type="checkbox" defaultChecked={project.featured === 1} /> 在首页精选展示</label>
        <p className="form-help">只有“已发布 + 公开”的项目才会出现在前台；AI 范围还需选择“允许公开 AI 使用”。</p>
      </fieldset>

      <div className="record-actions"><button className="button primary" type="submit">保存并同步</button>{project.status === "published" && project.visibility === "public" ? <Link href={`/projects/${project.slug}`}>查看公开页面 ↗</Link> : <Link href="/owner/projects">返回列表</Link>}</div>
    </form>
    <form className="delete-panel"><div><b>删除项目</b><p>将同时移除公开页面和对应知识库内容，此操作不可恢复。</p></div><ConfirmActionButton action={deleteProject.bind(null, id)} message="确定永久删除这个项目及其公开知识吗？">永久删除项目</ConfirmActionButton></form>
  </OwnerSection>;
}
