"use client";

import { useActionState } from "react";
import { loginOwner, type LoginState } from "@/app/login/actions";

const initialState: LoginState = { error: "", email: "" };

export function LoginForm() {
  const [state, action, pending] = useActionState(loginOwner, initialState);
  return <form className="login-form" action={action}><label htmlFor="email">邮箱</label><input id="email" name="email" type="email" autoComplete="username" defaultValue={state.email} required /><label htmlFor="password">密码</label><input id="password" name="password" type="password" autoComplete="current-password" required minLength={12} /><button className="button primary" disabled={pending}>{pending ? "验证中…" : "进入私人空间 →"}</button>{state.error ? <p className="form-error" role="alert" aria-live="polite">{state.error}</p> : null}</form>;
}
