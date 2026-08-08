import Link from "next/link";
import { SignOutButton } from "./sign-out-button";

export function OwnerNav({ active }: { active: string }) {
  const items = [["dashboard", "⌂　概览", "/owner"], ["diary", "▤　日记", "/owner/diary"], ["gallery", "▦　相册", "/owner/gallery"], ["videos", "▷　视频", "/owner/videos"], ["projects", "◇　项目", "/owner/projects"], ["profile", "◎　个人资料", "/owner/profile"], ["knowledge", "✦　知识库", "/owner/knowledge"], ["analytics", "⌁　访问分析", "/owner/analytics"], ["data", "⇩　数据导出", "/owner/data"], ["security", "◆　安全", "/owner/security"]];
  return <><a className="skip-link" href="#main-content">跳到主要内容</a><aside className="owner-sidebar"><div className="owner-brand"><span>X</span><b>私人空间</b></div><nav aria-label="私人空间导航">{items.map(([id,label,href])=><Link key={id} className={active===id?"active":""} aria-current={active === id ? "page" : undefined} href={href}>{label}</Link>)}</nav><Link className="public-link" href="/">↗ 查看公开站点</Link><SignOutButton /></aside></>;
}
