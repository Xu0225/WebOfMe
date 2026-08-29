"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";

export type LoginState = { error: string; account: string };

const loginInput = z.object({
  account: z.string().trim().min(1).max(240),
  password: z.string().min(12).max(128),
});

const emailInput = z.string().email().max(240);
const accountName = /^[a-zA-Z0-9._-]+$/;

function accountToEmail(account: string) {
  if (account.includes("@")) return emailInput.safeParse(account).data;
  if (!accountName.test(account)) return undefined;
  return `${account.toLowerCase()}@local.invalid`;
}

export async function loginOwner(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const account = typeof formData.get("account") === "string" ? String(formData.get("account")) : "";
  const parsed = loginInput.safeParse({ account, password: formData.get("password") });
  const email = parsed.success ? accountToEmail(parsed.data.account) : undefined;
  if (!parsed.success || !email) return { error: "请输入有效账号和至少 12 位密码。", account };

  try {
    const result = await auth.api.signInEmail({ body: { email, password: parsed.data.password, rememberMe: true }, headers: await headers() });
    if ("twoFactorRedirect" in result && result.twoFactorRedirect) redirect("/login/two-factor");
  } catch {
    return { error: "账号或密码不正确，或登录请求暂时不可用。", account: parsed.data.account };
  }
  redirect("/owner");
}
