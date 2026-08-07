"use client";

import { useState, useTransition } from "react";
import { evaluatePublicRetrieval } from "@/modules/content/knowledge-actions";

type Result = Awaited<ReturnType<typeof evaluatePublicRetrieval>>;

export function RetrievalEvaluation() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<Result | null>(null);
  return <section className="retrieval-evaluation"><div><span className="kicker">RETRIEVAL EVALUATION</span><h2>检索质量自测</h2><p>使用公开知识标题作为查询，检查正确来源能否进入 Top 1 与 Top 3。配置 Embedding 后会自动评估混合检索。</p></div><button className="button secondary" type="button" disabled={pending} onClick={() => startTransition(async () => setResult(await evaluatePublicRetrieval()))}>{pending ? "评估中…" : "运行评估"}</button>{result ? <div className="evaluation-result">{result.ok ? <><b>{result.mode === "hybrid" ? "混合检索" : "关键词检索"}</b><strong>Top 1 · {result.top1}%</strong><strong>Top 3 · {result.top3}%</strong><small>{result.cases} 个样本 · {new Date(result.evaluatedAt).toLocaleString("zh-CN")}</small></> : <p>{result.message}</p>}</div> : null}</section>;
}
