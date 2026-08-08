import Link from "next/link";
import { IdentityCard } from "@/components/identity-card";
import { ProjectCard } from "@/components/project-card";
import { SiteHeader } from "@/components/site-header";
import { getPublicProjects } from "@/modules/content/queries";
import { getPublicProfile } from "@/modules/content/profile-queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [allProjects, profile] = await Promise.all([getPublicProjects(), getPublicProfile()]);
  const selected = allProjects.filter((project) => project.featured).slice(0, 2);
  const projects = selected.length ? selected : allProjects.slice(0, 2);

  return <>
    <div className="ambient" aria-hidden="true" />
    <SiteHeader />
    <main id="main-content" tabIndex={-1}>
      <section className="hero shell">
        <div className="hero-copy">
          <p className="eyebrow"><i /> {profile.availability}</p>
          <h1>你好，我是{profile.displayName}。<span>{profile.headline}</span></h1>
          <p className="lead">{profile.summary}</p>
          <div className="hero-actions"><Link className="button primary" href="/projects">探索项目 ↗</Link><Link className="button secondary" href="/ask">问问我的 AI ⌁</Link></div>
          <dl className="signals"><div><dt>{String(allProjects.length).padStart(2, "0")}</dt><dd>个公开项目</dd></div><div><dt>{String(profile.focusAreas.length).padStart(2, "0")}</dt><dd>个关注方向</dd></div><div><dt>∞</dt><dd>持续探索</dd></div></dl>
        </div>
        <IdentityCard name={profile.displayName} city={profile.city} avatarAssetId={profile.avatarAssetId} />
      </section>
      <section className="work shell">
        <header><div><span className="kicker">SELECTED WORK</span><h2>精选项目</h2></div><Link href="/projects">查看全部 →</Link></header>
        {projects.length ? <div className="project-grid">{projects.map((project, index) => <ProjectCard key={project.id} index={String(index + 1).padStart(2, "0")} kind={project.featured ? "FEATURED" : "PROJECT"} title={project.title} description={project.shortDescription} tags={project.tags.length ? project.tags : ["CASE STUDY", "PUBLIC"]} variant={index % 2 === 0 ? "system" : "network"} href={`/projects/${project.slug}`} />)}</div> : <div className="empty-featured"><span>NO PUBLIC PROJECTS YET</span><p>第一批项目正在整理，稍后再来看看。</p></div>}
      </section>
    </main>
  </>;
}
