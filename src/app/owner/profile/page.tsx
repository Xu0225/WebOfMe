import type { Metadata } from "next";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { updateProfile } from "@/modules/content/profile-actions";
import { getOwnerProfile } from "@/modules/content/profile-queries";

export const metadata: Metadata = { title: "个人资料" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const profile = await getOwnerProfile();
  const skillText = profile.skills.map((group) => `${group.category} | ${group.items.join("，")}`).join("\n");
  const experienceText = profile.experiences.map((item) => [item.time, item.role, item.organization, item.description].join(" | ")).join("\n");
  const educationText = profile.educations.map((item) => [item.time, item.school, item.program, item.description].join(" | ")).join("\n");
  const socialText = profile.socialLinks.map((item) => `${item.label} | ${item.url}`).join("\n");

  return <OwnerSection active="profile" eyebrow="PUBLIC PROFILE" title="个人资料" description="这里保存的内容会同步显示在首页、简历和关于页面。">
    <form className="record-form profile-form" action={updateProfile}>
      <div className="field-grid">
        <label>显示名称<input name="displayName" defaultValue={profile.displayName} required maxLength={80} /></label>
        <label>所在城市<input name="city" defaultValue={profile.city ?? ""} maxLength={120} /></label>
        <label>公开邮箱<input name="publicEmail" type="email" defaultValue={profile.publicEmail ?? ""} maxLength={240} /></label>
        <label>当前状态<input name="availability" defaultValue={profile.availability} maxLength={160} /></label>
      </div>
      <label>首页标题</label><input name="headline" defaultValue={profile.headline} maxLength={160} />
      <label>个人摘要</label><textarea name="summary" defaultValue={profile.summary} rows={4} maxLength={1000} />
      <label>关于我</label><textarea name="about" defaultValue={profile.about} rows={8} maxLength={10000} />
      <label>关注方向</label><textarea name="focusAreas" defaultValue={profile.focusAreas.join("\n")} rows={5} /><small className="form-help">每行一个方向。</small>
      <label>技能分组</label><textarea name="skills" defaultValue={skillText} rows={6} /><small className="form-help">每行格式：分类 | 技能1，技能2</small>
      <label>工作经历</label><textarea name="experiences" defaultValue={experienceText} rows={8} /><small className="form-help">每行格式：时间 | 职位 | 组织 | 描述</small>
      <label>教育经历</label><textarea name="educations" defaultValue={educationText} rows={5} /><small className="form-help">每行格式：时间 | 学校 | 专业/项目 | 描述</small>
      <label>社交链接</label><textarea name="socialLinks" defaultValue={socialText} rows={5} /><small className="form-help">每行格式：名称 | https://地址</small>
      <div className="record-actions"><button className="button primary" type="submit">保存公开资料</button><Link href="/" target="_blank">预览公开站点 ↗</Link></div>
    </form>
  </OwnerSection>;
}
