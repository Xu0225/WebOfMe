"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeSwitcher } from "./theme-switcher";
import { siteMark, siteName, siteWordmark } from "@/lib/site-brand";

const navigation = [
  { href: "/", label: "首页" },
  { href: "/projects", label: "项目" },
  { href: "/gallery", label: "相册" },
  { href: "/resume", label: "简历" },
  { href: "/about", label: "关于" },
  { href: "/ask", label: "问问 AI" },
  { href: "/search", label: "搜索" },
];

export function SiteHeader() {
  const pathname = usePathname();
  return <>
    <a className="skip-link" href="#main-content">跳到主要内容</a>
    <header className="site-header shell">
      <Link className="brand" href="/" aria-label={`${siteName} 首页`}><span>{siteMark}</span><b>{siteWordmark}</b></Link>
      <nav aria-label="主要导航">
        {navigation.map((item) => { const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href); return <Link className={active ? "active" : undefined} aria-current={active ? "page" : undefined} href={item.href} key={item.href}>{item.label}</Link>; })}
      </nav>
      <div className="header-actions"><Link className="owner-entry" href="/owner" aria-label="进入私人空间">⌂ <span>私人空间</span></Link><ThemeSwitcher /></div>
    </header>
  </>;
}
