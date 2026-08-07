"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { usePasskeyAvailable } from "@/hooks/use-passkey-available";

type PasskeyItem = { id: string; name?: string; deviceType: string; backedUp: boolean; createdAt?: string | Date };

export function PasskeySettings() {
  const passkeys = authClient.useListPasskeys();
  const items = (passkeys.data ?? []) as PasskeyItem[];
  const available = usePasskeyAvailable();
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function add() {
    if (!available) return;
    setPending(true); setMessage("");
    const result = await authClient.passkey.addPasskey({ name: name.trim() || "我的设备", authenticatorAttachment: "platform" });
    setPending(false);
    if (result.error) { setMessage("通行密钥创建失败、被取消或该设备已经注册。"); return; }
    setName(""); setMessage("Passkey 已添加，可用于免密码登录。"); await passkeys.refetch();
  }

  async function remove(id: string) {
    if (!window.confirm("确定删除这枚 Passkey 吗？")) return;
    setPending(true); setMessage("");
    const response = await fetch("/api/auth/passkey/delete-passkey", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    setPending(false);
    if (!response.ok) { setMessage("Passkey 删除失败，请刷新后重试。"); return; }
    setMessage("Passkey 已删除。"); await passkeys.refetch();
  }

  return <section className="security-card passkey-card"><span className={`security-state ${available ? "enabled" : "disabled"}`}>{available ? "● 当前连接可用" : "○ 当前连接不可用"}</span><h2>Passkey 通行密钥</h2><p>使用 Windows Hello、Touch ID 或设备解锁方式登录。通行密钥绑定当前站点域名；从局域网 IP 访问时需要先启用 HTTPS。</p><div className="passkey-create"><input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} placeholder="设备名称，例如：我的笔记本"/><button className="button secondary" type="button" onClick={add} disabled={!available || pending}>{pending ? "处理中…" : "添加当前设备"}</button></div>{!available ? <p className="secure-context-note">请在本机通过 localhost 使用，或部署 HTTPS 域名后再添加。</p> : null}<div className="passkey-list">{items.map((item) => <article key={item.id}><div><b>{item.name || "未命名设备"}</b><small>{item.deviceType === "multiDevice" || item.backedUp ? "可同步 Passkey" : "当前设备 Passkey"}{item.createdAt ? ` · ${new Date(item.createdAt).toLocaleDateString("zh-CN")}` : ""}</small></div><button type="button" onClick={() => void remove(item.id)} disabled={pending}>删除</button></article>)}{!items.length ? <p>尚未添加 Passkey。</p> : null}</div>{message ? <p className="form-status">{message}</p> : null}</section>;
}
