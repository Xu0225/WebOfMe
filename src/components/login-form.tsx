"use client";

import { useActionState } from "react";
import { loginOwner, type LoginState } from "@/app/login/actions";

const initialState: LoginState = { error: "", account: "" };

export function LoginForm() {
  const [state, action, pending] = useActionState(loginOwner, initialState);
  return <form className="login-form" action={action}><label htmlFor="account">账号</label><input id="account" name="account" type="text" autoComplete="username" defaultValue={state.account} required /><label htmlFor="password">密码</label><input id="password" name="password" type="password" autoComplete="current-password" required minLength={12} /><button className="button primary" disabled={pending}>{pending ? "验证中…" : "进入私人空间 →"}</button>{state.error ? <p className="form-error" role="alert" aria-live="polite">{state.error}</p> : null}</form>;
}
