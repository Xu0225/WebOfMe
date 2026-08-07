import type { Metadata } from "next";
import { PageIntro, PublicShell } from "@/components/public-shell";

export const metadata: Metadata = { title: "关于" };

export default function AboutPage() {
  return <PublicShell><PageIntro eyebrow="ABOUT / BEYOND THE RESUME" title="关于我">简历之外，那些真正驱动选择、兴趣和长期方向的东西。</PageIntro><div className="about-layout"><div className="about-portrait"><span>XU</span><small>PORTRAIT PLACEHOLDER</small></div><div className="prose large"><p>我喜欢构建能够被真正使用、也值得长期维护的东西。对我来说，技术不只是实现功能，它也在塑造人与信息相处的方式。</p><p>这个空间会逐渐收录项目、公开思考和生活中的观察。与其追逐短暂的新鲜感，我更在意系统是否清晰、数据是否真正属于自己，以及体验能否经得住时间。</p><h2>目前关注</h2><ul><li>AI 如何成为可靠的个人知识界面</li><li>本地优先、隐私和数据所有权</li><li>兼具表达力与可用性的数字产品</li></ul></div></div></PublicShell>;
}
