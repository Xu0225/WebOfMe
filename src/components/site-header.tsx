import Link from "next/link";
import { ThemeSwitcher } from "./theme-switcher";

export function SiteHeader() {
  return (
    <header className="site-header shell">
      <Link className="brand" href="/" aria-label="WebOfXu 首页"><span>X</span><b>WEB OF XU</b></Link>
      <nav aria-label="主要导航">
        <Link className="active" href="/">首页</Link><Link href="/projects">项目</Link><Link href="/gallery">相册</Link><Link href="/resume">简历</Link><Link href="/about">关于</Link><Link href="/ask">问问 AI</Link><Link href="/search">搜索</Link>
      </nav>
      <div className="header-actions"><Link className="owner-entry" href="/owner" aria-label="进入私人空间">⌂ <span>私人空间</span></Link><ThemeSwitcher /></div>
    </header>
  );
}
