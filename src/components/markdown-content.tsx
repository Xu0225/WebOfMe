import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function MarkdownContent({ children, className = "prose" }: { children: string; className?: string }) {
  return <div className={className}><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
    a: ({ href, children: label }) => <a href={href} target="_blank" rel="nofollow noreferrer">{label}</a>,
    img: ({ alt }) => <span className="markdown-image-blocked">[外部图片已隐藏：{alt || "无说明"}]</span>,
  }}>{children}</ReactMarkdown></div>;
}
