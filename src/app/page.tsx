import Link from "next/link";
import { IdentityCard } from "@/components/identity-card";
import { ProjectCard } from "@/components/project-card";
import { SiteHeader } from "@/components/site-header";
import { getPublicProjects } from "@/modules/content/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const allProjects = await getPublicProjects();
  const selected = allProjects.filter((project) => project.featured).slice(0, 2);
  const projects = selected.length ? selected : allProjects.slice(0, 2);

  return <>
    <div className="ambient" aria-hidden="true" />
    <SiteHeader />
    <main>
      <section className="hero shell">
        <div className="hero-copy">
          <p className="eyebrow"><i /> AVAILABLE FOR INTERESTING THINGS</p>
          <h1>你好，我是徐。<span>在代码与生活之间，构建有意义的东西。</span></h1>
          <p className="lead">这里收录我的项目、经历和思考。它也是一个持续生长的个人数字空间。</p>
          <div className="hero-actions"><Link className="button primary" href="/projects">探索项目 ↗</Link><Link className="button secondary" href="/ask">问问我的 AI ⌁</Link></div>
          <dl className="signals"><div><dt>{String(allProjects.length).padStart(2, "0")}</dt><dd>个公开项目</dd></div><div><dt>04</dt><dd>个关注方向</dd></div><div><dt>∞</dt><dd>持续探索</dd></div></dl>
        </div>
        <IdentityCard />
      </section>
      <section className="work shell">
        <header><div><span className="kicker">SELECTED WORK</span><h2>精选项目</h2></div><Link href="/projects">查看全部 →</Link></header>
        {projects.length ? <div className="project-grid">{projects.map((project, index) => <ProjectCard key={project.id} index={String(index + 1).padStart(2, "0")} kind={project.featured ? "FEATURED" : "PROJECT"} title={project.title} description={project.shortDescription} tags={["CASE STUDY", "PUBLIC"]} variant={index % 2 === 0 ? "system" : "network"} href={`/projects/${project.slug}`} />)}</div> : <div className="empty-featured"><span>NO PUBLIC PROJECTS YET</span><p>第一批项目正在整理，稍后再来看看。</p></div>}
      </section>
    </main>
  </>;
}
