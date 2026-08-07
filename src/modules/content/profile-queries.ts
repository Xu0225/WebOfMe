import "server-only";

import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { profiles } from "./schema";

const fallback = {
  id: null as string | null,
  avatarAssetId: null as string | null,
  displayName: "徐",
  headline: "在代码与生活之间，构建有意义的东西。",
  summary: "这里收录我的项目、经历和思考。它也是一个持续生长的个人数字空间。",
  about: "我喜欢构建能够被真正使用、也值得长期维护的东西。对我来说，技术不只是实现功能，它也在塑造人与信息相处的方式。",
  city: null as string | null,
  publicEmail: null as string | null,
  availability: "AVAILABLE FOR INTERESTING THINGS",
  focusAreas: ["AI 如何成为可靠的个人知识界面", "本地优先、隐私和数据所有权", "兼具表达力与可用性的数字产品"],
  skills: [
    { category: "工程", items: ["TypeScript", "React", "Next.js", "PostgreSQL"] },
    { category: "智能应用", items: ["RAG", "向量检索", "模型集成", "评估"] },
    { category: "产品", items: ["需求设计", "原型", "交互", "系统规划"] },
  ],
  experiences: [] as Array<{ time: string; role: string; organization: string; description: string }>,
  educations: [] as Array<{ time: string; school: string; program: string; description: string }>,
  socialLinks: [] as Array<{ label: string; url: string }>,
};

async function readProfile() {
  const [profile] = await db.select().from(profiles).limit(1);
  return profile ? {
    id: profile.id,
    avatarAssetId: profile.avatarAssetId,
    displayName: profile.displayName,
    headline: profile.headline ?? fallback.headline,
    summary: profile.summary ?? fallback.summary,
    about: profile.about ?? fallback.about,
    city: profile.city,
    publicEmail: profile.publicEmail,
    availability: profile.availability ?? fallback.availability,
    focusAreas: profile.focusAreas,
    skills: profile.skills,
    experiences: profile.experiences,
    educations: profile.educations,
    socialLinks: profile.socialLinks,
  } : fallback;
}

export async function getPublicProfile() {
  return readProfile();
}

export async function getOwnerProfile() {
  await verifySession();
  return readProfile();
}
