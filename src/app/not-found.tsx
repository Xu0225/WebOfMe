import Link from "next/link";
import { PublicShell } from "@/components/public-shell";

export default function NotFound() { return <PublicShell><div className="not-found"><span>404 / SIGNAL LOST</span><h1>这里还没有内容。</h1><p>它可能尚未发布，也可能已经移动。</p><Link className="button primary" href="/">返回首页</Link></div></PublicShell>; }
