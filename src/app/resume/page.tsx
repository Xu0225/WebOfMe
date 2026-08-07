import type { Metadata } from "next";
import { PageIntro, PublicShell } from "@/components/public-shell";

export const metadata: Metadata = { title: "简历" };

const experience = [
  { time:"待配置", role:"最近经历", org:"组织 / 团队", text:"这里将展示你的职责、关键工作和可验证成果。" },
  { time:"待配置", role:"过往经历", org:"组织 / 团队", text:"简历内容会从私人后台维护，而不是写死在页面代码中。" },
];

export default function ResumePage() {
  return <PublicShell><div className="resume-head"><PageIntro eyebrow="PROFILE / RESUME" title="经历与能力">当前内容为结构占位，之后可在私人后台替换为真实资料。</PageIntro><span className="print-hint">浏览器打印 / PDF ↗</span></div><div className="resume-layout"><aside><section><span>FOCUS</span><p>产品工程<br />Web 系统<br />AI 应用</p></section><section><span>CONTACT</span><p>待配置邮箱<br />待配置城市</p></section></aside><div><section className="resume-section"><h2>经历</h2>{experience.map(item=><article key={item.role}><time>{item.time}</time><div><h3>{item.role}</h3><b>{item.org}</b><p>{item.text}</p></div></article>)}</section><section className="resume-section"><h2>技能</h2><div className="skill-groups"><div><b>工程</b><p>TypeScript · React · Next.js · PostgreSQL</p></div><div><b>智能应用</b><p>RAG · 向量检索 · 模型集成 · 评估</p></div><div><b>产品</b><p>需求设计 · 原型 · 交互 · 系统规划</p></div></div></section></div></div></PublicShell>;
}
