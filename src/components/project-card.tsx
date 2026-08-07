import Link from "next/link";

type ProjectCardProps = { index: string; kind: string; title: string; description: string; tags: string[]; variant: "system" | "network"; href: string };

export function ProjectCard({ index, kind, title, description, tags, variant, href }: ProjectCardProps) {
  return (
    <Link className="project-card" href={href}>
      <div className={`project-art ${variant}`} aria-hidden="true">
        {variant === "system" ? <strong>PERSONAL<br />OPERATING<br />SYSTEM</strong> : <div className="network-nodes"><i /><i /><i /><i /></div>}
      </div>
      <div className="project-body"><span>{index} / {kind}</span><h3>{title}</h3><p>{description}</p><div className="tags">{tags.map((tag) => <small key={tag}>{tag}</small>)}</div></div>
    </Link>
  );
}
