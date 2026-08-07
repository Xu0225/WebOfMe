"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";

export type LoginState = { error: string; email: string };

const loginInput = z.object({
  email: z.string().trim().email().max(240),
  password: z.string().min(12).max(128),
});

export async function loginOwner(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginInput.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "请输入有效邮箱和至少 12 位密码。", email: typeof formData.get("email") === "string" ? String(formData.get("email")) : "" };

  try {
    const result = await auth.api.signInEmail({ body: { ...parsed.data, rememberMe: true }, headers: await headers() });
    if ("twoFactorRedirect" in result && result.twoFactorRedirect) redirect("/login/two-factor");
  } catch {
    return { error: "邮箱或密码不正确，或登录请求暂时不可用。", email: parsed.data.email };
  }
  redirect("/owner");
}
