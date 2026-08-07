import type { Metadata } from "next";
import { OwnerSection } from "@/components/owner-section";
import { TwoFactorSettings } from "@/components/two-factor-settings";
import { PasskeySettings } from "@/components/passkey-settings";
import { verifySession } from "@/lib/dal";

export const metadata: Metadata = { title: "账户安全" };
export const dynamic = "force-dynamic";

export default async function SecurityPage() {
  const session = await verifySession();
  const enabled = "twoFactorEnabled" in session.user && session.user.twoFactorEnabled === true;
  return <OwnerSection active="security" eyebrow="OWNER SECURITY" title="账户安全" description="管理私人空间的第二重身份验证和无密码登录。"><div className="security-stack"><TwoFactorSettings enabled={enabled}/><PasskeySettings/></div><section className="security-guidance"><h2>安全建议</h2><ul><li>备用码只保存在密码管理器，不要与登录密码放在同一处。</li><li>局域网 HTTP 适合可信家庭网络；公网访问必须启用 HTTPS。</li><li>更换手机前先迁移验证器，或确认备用码仍然可用。</li></ul></section></OwnerSection>;
}
