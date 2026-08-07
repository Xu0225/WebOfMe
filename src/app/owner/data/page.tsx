import type { Metadata } from "next";
import { OwnerSection } from "@/components/owner-section";
import { getExportSummary } from "@/modules/content/export-service";

export const metadata: Metadata = { title: "数据导出" };
export const dynamic = "force-dynamic";

export default async function DataExportPage() {
  const summary = await getExportSummary();
  return <OwnerSection active="data" eyebrow="DATA PORTABILITY" title="数据导出" description="随时下载可读、可迁移的个人内容副本。"><div className="export-summary"><span>{summary.diaries}<small>日记</small></span><span>{summary.projects}<small>项目</small></span><span>{summary.photos}<small>照片</small></span><span>{summary.albums}<small>相册</small></span><span>{summary.revisions}<small>历史版本</small></span></div><section className="portable-download"><div><span className="kicker">PORTABLE ARCHIVE</span><h2>完整便携 ZIP</h2><p>流式打包结构化内容、日记 Markdown、照片清单和全部原图，适合迁移到其他设备或服务。</p></div><a className="button primary" href="/api/owner/export?format=archive" download>下载完整 ZIP</a></section><div className="export-grid"><article><span>JSON</span><h2>完整结构化内容</h2><p>包含资料、项目与私人笔记、日记与历史版本、相册、照片元数据和知识文档状态，不包含密码、会话、API Key 与向量。</p><a className="button secondary" href="/api/owner/export?format=json" download>下载 JSON</a></article><article><span>MARKDOWN</span><h2>日记 Markdown</h2><p>将所有日记合并为标准 Markdown，保留标题、标签、心情、可见性和记录时间等 front matter。</p><a className="button secondary" href="/api/owner/export?format=diary-markdown" download>下载 Markdown</a></article><article><span>CSV</span><h2>照片原图清单</h2><p>包含原图下载地址、文件类型、字节数、SHA-256、相册和可见性，可用于媒体核对与迁移。</p><a className="button secondary" href="/api/owner/export?format=photo-manifest" download>下载 CSV</a></article></div><section className="export-backup-note"><h2>完整灾难恢复</h2><p>便携 ZIP 适合内容迁移，但不包含认证表。可完整恢复数据库和账号的灾难恢复包仍使用服务器命令 <code>pnpm backup:create</code>，并用 <code>pnpm backup:verify</code> 校验。</p></section></OwnerSection>;
}
