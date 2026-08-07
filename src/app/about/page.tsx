import type { Metadata } from "next";
import { PageIntro, PublicShell } from "@/components/public-shell";
import Image from "next/image";
import { getPublicProfile } from "@/modules/content/profile-queries";

export const metadata: Metadata = { title: "关于" };

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const profile = await getPublicProfile();
  return <PublicShell><PageIntro eyebrow="ABOUT / BEYOND THE RESUME" title="关于我">简历之外，那些真正驱动选择、兴趣和长期方向的东西。</PageIntro><div className="about-layout"><div className={`about-portrait${profile.avatarAssetId ? " has-image" : ""}`}>{profile.avatarAssetId ? <Image src={`/api/media/${profile.avatarAssetId}`} alt={`${profile.displayName}的头像`} width={900} height={1100} unoptimized priority/> : <span>{profile.displayName.slice(0, 2).toUpperCase()}</span>}<small>{profile.city || "PERSONAL PORTRAIT"}</small></div><div className="prose large">{profile.about.split(/\n{2,}/).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}<h2>目前关注</h2><ul>{profile.focusAreas.map((item) => <li key={item}>{item}</li>)}</ul>{profile.socialLinks.length ? <><h2>找到我</h2><div className="social-links">{profile.socialLinks.map((item) => <a key={item.url} href={item.url} target="_blank" rel="noreferrer">{item.label} ↗</a>)}</div></> : null}</div></div></PublicShell>;
}
