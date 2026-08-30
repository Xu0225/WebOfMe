"use client";

import QRCode from "qrcode";
import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { siteName } from "@/lib/site-brand";

type Setup = { uri: string; backupCodes: string[] };

export function TwoFactorSettings({ enabled }: { enabled: boolean }) {
  const [isEnabled, setIsEnabled] = useState(enabled);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<Setup | null>(null);
  const [qrCode, setQrCode] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => { if (setup?.uri) void QRCode.toDataURL(setup.uri, { width: 260, margin: 2, errorCorrectionLevel: "M" }).then(setQrCode); }, [setup]);

  async function begin(event: FormEvent) {
    event.preventDefault(); setPending(true); setMessage("");
    const result = await authClient.twoFactor.enable({ password, issuer: siteName });
    setPending(false); setPassword("");
    if (result.error || !result.data) { setMessage("密码验证失败，无法开始设置。"); return; }
    setSetup({ uri: result.data.totpURI, backupCodes: result.data.backupCodes });
  }

  async function confirm(event: FormEvent) {
    event.preventDefault(); setPending(true); setMessage("");
    const result = await authClient.twoFactor.verifyTotp({ code: code.replace(/\s/g, "") });
    setPending(false);
    if (result.error) { setMessage("动态验证码不正确，请等待新验证码后重试。"); return; }
    setIsEnabled(true); setSetup(null); setQrCode(""); setCode(""); setMessage("双因素认证已启用，请妥善保存备用码。");
  }

  async function disable(event: FormEvent) {
    event.preventDefault(); setPending(true); setMessage("");
    const result = await authClient.twoFactor.disable({ password });
    setPending(false); setPassword("");
    if (result.error) { setMessage("密码验证失败，未能关闭双因素认证。"); return; }
    setIsEnabled(false); setMessage("双因素认证已关闭。");
  }

  if (setup) return <section className="security-card"><span className="security-state pending">等待验证</span><h2>扫描二维码</h2><p>使用 1Password、Microsoft Authenticator、Google Authenticator 等应用扫描。扫描后输入当前 6 位验证码完成启用。</p>{qrCode ? <Image className="totp-qr" src={qrCode} alt="TOTP 设置二维码" width={260} height={260} unoptimized/> : null}<details><summary>无法扫描？查看配置 URI</summary><code className="totp-uri">{setup.uri}</code></details><div className="backup-codes"><b>备用码（只显示这一次）</b><p>每枚只能使用一次，请保存到密码管理器。</p><div>{setup.backupCodes.map((item) => <code key={item}>{item}</code>)}</div></div><form onSubmit={confirm}><label>6 位动态验证码<input value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" autoComplete="one-time-code" minLength={6} maxLength={8} required/></label><button className="button primary" disabled={pending}>{pending ? "验证中…" : "确认并启用"}</button></form>{message ? <p className="form-status">{message}</p> : null}</section>;

  return <section className="security-card"><span className={`security-state ${isEnabled ? "enabled" : "disabled"}`}>{isEnabled ? "● 已启用" : "○ 未启用"}</span><h2>TOTP 双因素认证</h2><p>{isEnabled ? "登录密码通过后，还需要身份验证器或备用码。" : "为私人空间增加动态验证码，防止密码泄露后被直接登录。"}</p><form onSubmit={isEnabled ? disable : begin}><label>确认当前密码<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" minLength={12} required/></label><button className={`button ${isEnabled ? "secondary" : "primary"}`} disabled={pending}>{pending ? "处理中…" : isEnabled ? "关闭双因素认证" : "开始设置"}</button></form>{message ? <p className="form-status">{message}</p> : null}</section>;
}
