import type { ReactNode } from "react";
import { SiteHeader } from "./site-header";

export function PublicShell({ children }: { children: ReactNode }) {
  return <><div className="ambient" aria-hidden="true" /><SiteHeader /><main id="main-content" className="public-page shell" tabIndex={-1}>{children}</main></>;
}

export function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return <header className="page-intro"><span className="kicker">{eyebrow}</span><h1>{title}</h1><p>{children}</p></header>;
}
