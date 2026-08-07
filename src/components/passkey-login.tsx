"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { usePasskeyAvailable } from "@/hooks/use-passkey-available";

export function PasskeyLogin() {
  const router = useRouter();
  const available = usePasskeyAvailable();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function signIn() {
    setPending(true); setError("");
    const result = await authClient.signIn.passkey();
    setPending(false);
    if (result.error) { setError("未找到可用通行密钥，或验证已取消。"); return; }
    router.replace("/owner"); router.refresh();
  }

  return <div className="passkey-login"><div className="auth-divider"><span>或</span></div><button className="button passkey-button" type="button" disabled={!available || pending} onClick={signIn}>{pending ? "等待设备验证…" : "使用 Passkey 登录"}</button>{!available ? <small>Passkey 需要 localhost 或 HTTPS 安全连接。</small> : null}{error ? <p className="form-error" role="alert">{error}</p> : null}</div>;
}
