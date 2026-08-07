"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function TwoFactorLogin() {
  const router = useRouter();
  const [mode, setMode] = useState<"totp" | "backup">("totp");
  const [code, setCode] = useState("");
  const [trustDevice, setTrustDevice] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault(); setPending(true); setError("");
    const result = mode === "totp" ? await authClient.twoFactor.verifyTotp({ code: code.replace(/\s/g, ""), trustDevice }) : await authClient.twoFactor.verifyBackupCode({ code: code.trim(), trustDevice });
    setPending(false);
    if (result.error) { setError("验证码无效、已使用或尝试次数过多。"); return; }
    router.replace("/owner"); router.refresh();
  }

  return <form className="login-form" onSubmit={submit}><div className="auth-mode-tabs"><button type="button" className={mode === "totp" ? "active" : ""} onClick={() => { setMode("totp"); setCode(""); }}>验证器</button><button type="button" className={mode === "backup" ? "active" : ""} onClick={() => { setMode("backup"); setCode(""); }}>备用码</button></div><label htmlFor="two-factor-code">{mode === "totp" ? "6 位动态验证码" : "一次性备用码"}</label><input id="two-factor-code" value={code} onChange={(event) => setCode(event.target.value)} inputMode={mode === "totp" ? "numeric" : "text"} autoComplete="one-time-code" required minLength={6} maxLength={32} autoFocus/><label className="trust-device"><input type="checkbox" checked={trustDevice} onChange={(event) => setTrustDevice(event.target.checked)}/>信任这台设备 30 天</label><button className="button primary" disabled={pending}>{pending ? "验证中…" : "完成验证 →"}</button>{error ? <p className="form-error" role="alert">{error}</p> : null}</form>;
}
