"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  async function signOut() { await authClient.signOut(); router.push("/"); router.refresh(); }
  return <button className="sign-out" type="button" onClick={signOut}>退出登录</button>;
}
