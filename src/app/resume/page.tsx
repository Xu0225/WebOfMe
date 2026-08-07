import type { Metadata } from "next";
import { PageIntro, PublicShell } from "@/components/public-shell";
import Image from "next/image";
import { getPublicProfile } from "@/modules/content/profile-queries";

export const metadata: Metadata = { title: "简历" };

export const dynamic = "force-dynamic";

export default async function ResumePage() {
  const profile = await getPublicProfile();
  return <PublicShell><div className="resume-head"><PageIntro eyebrow="PROFILE / RESUME" title="经历与能力">{profile.summary}</PageIntro><span className="print-hint">浏览器打印 / PDF ↗</span></div><div className="resume-layout"><aside>{profile.avatarAssetId ? <Image className="resume-avatar" src={`/api/media/${profile.avatarAssetId}`} alt={`${profile.displayName}的头像`} width={460} height={460} unoptimized/> : null}<section><span>FOCUS</span><p>{profile.focusAreas.join("\n")}</p></section><section><span>CONTACT</span><p>{[profile.publicEmail, profile.city].filter(Boolean).join("\n") || "暂未公开"}</p></section></aside><div><section className="resume-section"><h2>经历</h2>{profile.experiences.map(item=><article key={`${item.time}-${item.role}`}><time>{item.time}</time><div><h3>{item.role}</h3><b>{item.organization}</b><p>{item.description}</p></div></article>)}{profile.experiences.length === 0 ? <p className="empty-state">经历内容正在整理中。</p> : null}</section>{profile.educations.length ? <section className="resume-section"><h2>教育</h2>{profile.educations.map(item=><article key={`${item.time}-${item.school}`}><time>{item.time}</time><div><h3>{item.program}</h3><b>{item.school}</b><p>{item.description}</p></div></article>)}</section> : null}<section className="resume-section"><h2>技能</h2><div className="skill-groups">{profile.skills.map(group=><div key={group.category}><b>{group.category}</b><p>{group.items.join(" · ")}</p></div>)}</div></section></div></div></PublicShell>;
}
