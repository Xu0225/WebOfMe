import type { Metadata, Viewport } from "next";
import "./globals.css";
import { themes } from "@/lib/themes";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || process.env.BETTER_AUTH_URL || "http://localhost:3000"),
  title: { default: "WebOfXu", template: "%s · WebOfXu" },
  description: "徐的项目、经历与个人数字空间。",
  applicationName: "WebOfXu",
  authors: [{ name: "徐" }],
  openGraph: { type: "website", locale: "zh_CN", siteName: "WebOfXu", title: "WebOfXu", description: "徐的项目、经历与个人数字空间。" },
  twitter: { card: "summary_large_image", title: "WebOfXu", description: "徐的项目、经历与个人数字空间。" },
};

export const viewport: Viewport = {
  colorScheme: "dark light",
  themeColor: "#071014",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const themeIds = JSON.stringify(themes.map((theme) => theme.id));
  return (
    <html lang="zh-CN" data-theme="cyber" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{const ids=${themeIds};const p=new URLSearchParams(location.search).get("theme");const s=localStorage.getItem("webofxu-theme");const t=ids.includes(p)?p:s;if(ids.includes(t))document.documentElement.dataset.theme=t;const b=localStorage.getItem("webofxu-theme-background");const unsafe=b&&[...b].some(c=>[10,13,34,39,92].includes(c.charCodeAt(0)));if(b&&(b.startsWith("/")||/^https?:\\/\\//i.test(b))&&!unsafe)document.documentElement.style.setProperty("--custom-background",'url("'+b+'")')}catch{}` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
