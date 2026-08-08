import type { Metadata } from "next";
import { AskClient } from "@/components/ask-client";
import { PublicShell } from "@/components/public-shell";
import { getPublicProfile } from "@/modules/content/profile-queries";

export const metadata: Metadata = { title: "问问我的 AI" };
export const dynamic = "force-dynamic";

export default async function AskPage() {
  const profile = await getPublicProfile();
  return <PublicShell><header className="ask-intro"><span>✦</span><div><small>PUBLIC KNOWLEDGE AGENT</small><h1>问问我的 AI</h1><p>它只依据我确认公开的简历、项目和自述作答，并附上资料来源。</p></div></header><AskClient ownerName={profile.displayName}/><p className="ai-disclaimer">AI 可能出错；重要信息请以引用的公开页面为准。</p></PublicShell>;
}
