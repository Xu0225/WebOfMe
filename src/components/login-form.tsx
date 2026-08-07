"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setPending(true);
    const result = await authClient.signIn.email({ email, password, callbackURL: "/owner" });
    setPending(false);
    if (result.error) { setError("邮箱或密码不正确，或登录请求暂时不可用。"); return; }
    router.push("/owner"); router.refresh();
  }

  return <form className="login-form" onSubmit={submit}><label htmlFor="email">邮箱</label><input id="email" type="email" autoComplete="username" value={email} onChange={(event)=>setEmail(event.target.value)} required /><label htmlFor="password">密码</label><input id="password" type="password" autoComplete="current-password" value={password} onChange={(event)=>setPassword(event.target.value)} required minLength={12} /><button className="button primary" disabled={pending}>{pending ? "验证中…" : "进入私人空间 →"}</button>{error ? <p className="form-error" role="alert">{error}</p> : null}</form>;
}
