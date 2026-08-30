import type { Metadata, Viewport } from "next";
import "./globals.css";
import { themes } from "@/lib/themes";
import { siteName } from "@/lib/site-brand";
import { ConnectionStatus } from "@/components/connection-status";
import { PageViewTracker } from "@/components/page-view-tracker";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || process.env.BETTER_AUTH_URL || "http://localhost:3000"),
  title: { default: siteName, template: `%s · ${siteName}` },
  description: "个人项目、经历与持续生长的数字空间。",
  applicationName: siteName,
  authors: [{ name: siteName }],
  openGraph: { type: "website", locale: "zh_CN", siteName, title: siteName, description: "个人项目、经历与持续生长的数字空间。" },
  twitter: { card: "summary_large_image", title: siteName, description: "个人项目、经历与持续生长的数字空间。" },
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
        <script dangerouslySetInnerHTML={{ __html: `try{const ids=${themeIds};const p=new URLSearchParams(location.search).get("theme");const s=localStorage.getItem("webofme-theme")??localStorage.getItem("webofxu-theme");const t=ids.includes(p)?p:s;if(ids.includes(t))document.documentElement.dataset.theme=t;const b=localStorage.getItem("webofme-theme-background")??localStorage.getItem("webofxu-theme-background");const unsafe=b&&[...b].some(c=>[10,13,34,39,92].includes(c.charCodeAt(0)));if(b&&(b.startsWith("/")||/^https?:\\/\\//i.test(b))&&!unsafe)document.documentElement.style.setProperty("--custom-background",'url("'+b+'")')}catch{}` }} />
        <script dangerouslySetInnerHTML={{ __html: `try{const r=document.documentElement,a=localStorage.getItem("webofme-theme-accent")??localStorage.getItem("webofxu-theme-accent");if(/^#[0-9a-f]{6}$/i.test(a)){const n=[a.slice(1,3),a.slice(3,5),a.slice(5,7)].map(x=>parseInt(x,16));r.style.setProperty("--accent",a);r.style.setProperty("--accent-soft","color-mix(in srgb, "+a+" 12%, transparent)");r.style.setProperty("--glow","color-mix(in srgb, "+a+" 20%, transparent)");r.style.setProperty("--accent-contrast",(n[0]*299+n[1]*587+n[2]*114)/1000<145?"#fff":"#061311")}const v=localStorage.getItem("webofme-theme-background-strength")??localStorage.getItem("webofxu-theme-background-strength"),m={soft:[88,97],balanced:[72,92],vivid:[48,78]};if(m[v]){r.style.setProperty("--image-shade-top",m[v][0]+"%");r.style.setProperty("--image-shade-bottom",m[v][1]+"%")}}catch{}` }} />
      </head>
      <body><ConnectionStatus /><PageViewTracker />{children}</body>
    </html>
  );
}
