import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "WebOfXu", template: "%s · WebOfXu" },
  description: "徐的项目、经历与个人数字空间。",
};

export const viewport: Viewport = {
  colorScheme: "dark light",
  themeColor: "#071014",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" data-theme="cyber" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{const t=localStorage.getItem("webofxu-theme");if(t==="cyber"||t==="minimal"||t==="system")document.documentElement.dataset.theme=t}catch{}` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
