import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/login-form";
import { PasskeyLogin } from "@/components/passkey-login";
import { siteMark, siteWordmark } from "@/lib/site-brand";

export const metadata: Metadata = { title: "登录私人空间" };

export default function LoginPage() {
  return <main className="auth-page"><div className="auth-card"><Link className="brand" href="/"><span>{siteMark}</span><b>{siteWordmark}</b></Link><div className="auth-copy"><span className="kicker">OWNER ACCESS / 001</span><h1>进入私人空间</h1><p>公开门户之外，只有所有者可以访问日记、照片和内容管理。</p></div><LoginForm/><PasskeyLogin/><small className="auth-note">系统仅开放所有者账号。登录请求受限流保护。</small></div></main>;
}
