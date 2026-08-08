import Image from "next/image";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const internalMediaPattern = /^\/api\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function MarkdownContent({ children, className = "prose" }: { children: string; className?: string }) {
  return <div className={className}><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
    a: ({ href, children: label }) => <a href={href} target="_blank" rel="nofollow noreferrer">{label}</a>,
    img: ({ src, alt }) => typeof src === "string" && internalMediaPattern.test(src)
      ? <figure className="project-visual"><Image src={src} alt={alt || "项目展示图"} width={1600} height={1000} sizes="(max-width: 700px) 100vw, 850px" unoptimized />{alt ? <figcaption>{alt}</figcaption> : null}</figure>
      : <span className="markdown-image-blocked">[外部图片已隐藏：{alt || "无说明"}]</span>,
  }}>{children}</ReactMarkdown></div>;
}
