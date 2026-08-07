import type { Metadata } from "next";
import Link from "next/link";
import { TwoFactorLogin } from "@/components/two-factor-login";

export const metadata: Metadata = { title: "双因素验证", robots: { index: false, follow: false } };

export default function TwoFactorLoginPage() {
  return <main className="auth-page"><div className="auth-card"><Link className="brand" href="/"><span>X</span><b>WEB OF XU</b></Link><div className="auth-copy"><span className="kicker">OWNER ACCESS / 002</span><h1>双因素验证</h1><p>输入身份验证器中的动态验证码，或使用一枚尚未用过的备用码。</p></div><TwoFactorLogin/><small className="auth-note">连续失败会触发账户级临时锁定。</small></div></main>;
}
