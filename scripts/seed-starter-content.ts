import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { knowledgeChunks, knowledgeDocuments, projects } from "../src/modules/content/schema";
import { siteName } from "../src/lib/site-brand";

const slug = "webofxu";

async function main() {
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);
const inserted = await db.insert(projects).values({
  slug,
  title: `${siteName} 个人数字空间`,
  shortDescription: "连接公开作品集、私人生活记录与可信知识问答的个人数字空间。",
  body: [
    `${siteName} 是一个长期自用的个人数字空间。它把对外展示和私人生活系统放在同一个产品中，同时通过严格的数据权限保持边界。`,
    "公开区域展示简历、项目、关于页面和知识库问答。私人区域只有所有者登录后才能访问，用于维护日记、照片、项目和知识索引。",
    "第一版采用 Next.js、TypeScript、PostgreSQL、pgvector 与 Better Auth，以模块化单体方式部署。云端问答模型使用 DeepSeek，回答只能基于明确公开并授权进入知识库的内容。",
    "视觉采用可切换主题系统，默认风格是低调赛博。系统初期运行在局域网，后续在完成 HTTPS、强认证、限流和备份恢复检查后再开放互联网访问。",
  ].join("\n\n"),
  status: "published",
  visibility: "public",
  aiScope: "public",
  featured: 1,
  sortOrder: 0,
  publishedAt: new Date(),
}).onConflictDoNothing({ target: projects.slug }).returning({ id: projects.id });

const project = inserted[0] ?? (await db.select({ id: projects.id }).from(projects).where(eq(projects.slug, slug)).limit(1))[0];
if (!project) throw new Error("Starter project could not be created.");
await db.delete(knowledgeDocuments).where(and(eq(knowledgeDocuments.sourceType, "project"), eq(knowledgeDocuments.sourceId, project.id)));
const [source] = await db.select().from(projects).where(eq(projects.id, project.id)).limit(1);
const [document] = await db.insert(knowledgeDocuments).values({ sourceType: "project", sourceId: source.id, title: source.title, visibility: "public", aiScope: "public", syncStatus: "ready", sourceUpdatedAt: source.updatedAt, syncedAt: new Date() }).returning({ id: knowledgeDocuments.id });
await db.insert(knowledgeChunks).values({ documentId: document.id, chunkIndex: 0, content: `${source.title}\n${source.shortDescription}\n${source.body}`, metadata: { sourceType: "project", sourceId: source.id, slug: source.slug, title: source.title } });
console.log(`Starter content is ready: ${slug}`);
await pool.end();
process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
