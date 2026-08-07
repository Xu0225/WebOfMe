import type { Metadata } from "next";
import { OwnerSection } from "@/components/owner-section";
import { RetrievalEvaluation } from "@/components/retrieval-evaluation";
import { getKnowledgeSummary, rebuildPublicKnowledge } from "@/modules/content/knowledge-actions";

export const metadata: Metadata = { title: "知识库" };
export const dynamic = "force-dynamic";

export default async function KnowledgePage() {
  const summary = await getKnowledgeSummary();
  const providerState = summary.configured ? "对话模型已配置" : "对话模型待配置";
  const retrievalState = summary.embeddingsConfigured ? "向量检索" : "关键词检索";

  return <OwnerSection active="knowledge" eyebrow="PUBLIC KNOWLEDGE BASE" title="知识库" description="只有明确公开并允许进入知识库的内容，才会被公开 AI 检索。">
    <div className="knowledge-state"><div><span className="healthy">● {providerState} · {retrievalState}</span><h2>{summary.documents.length} 条公开知识</h2><p>{summary.embedded} / {summary.chunks} 个片段已有向量；项目保存时自动同步，也可以完整重建。</p></div><form action={rebuildPublicKnowledge}><button className="button primary" type="submit">重新同步</button></form></div>
    <RetrievalEvaluation />
    <div className="manage-list knowledge-list">{summary.documents.map((document) => <article key={document.id}><span className="kicker">PUBLIC · {document.syncStatus.toUpperCase()}</span><h2>{document.title}</h2><p>索引状态：{document.syncStatus}</p></article>)}{summary.documents.length === 0 ? <p className="empty-state">还没有公开知识。先发布一个项目，并允许公开 AI 使用。</p> : null}</div>
  </OwnerSection>;
}
