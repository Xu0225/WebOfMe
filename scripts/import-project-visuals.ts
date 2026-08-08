import "dotenv/config";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import sharp from "sharp";
import { albums, knowledgeChunks, knowledgeDocuments, mediaAssets, photos, projects } from "../src/modules/content/schema";

type Visual = {
  slug: string;
  key: string;
  title: string;
  caption: string;
  slide: number;
  crop: { left: number; top: number; width: number; height: number };
  cover?: boolean;
};

const visuals: Visual[] = [
  { slug: "captcha-multiview-anomaly-detection", key: "behavior-workflow", title: "鼠标行为异常检测工作流", caption: "从用户行为源数据、特征工程和数据增强到模型训练、堆叠与推理部署的完整流程。", slide: 6, crop: { left: 28, top: 342, width: 605, height: 365 }, cover: true },
  { slug: "captcha-multiview-anomaly-detection", key: "multiview-stacking", title: "多视图集成学习数据流", caption: "多视图子模型、Stacking 集成与端云协同异常检测的数据流设计。", slide: 6, crop: { left: 635, top: 342, width: 598, height: 365 } },
  { slug: "amr-backdoor-attack-defense", key: "amr-architecture", title: "AMR 后门攻防总体架构", caption: "从 IQ 信号投毒、多模调制识别、后门攻击到多阶段防御评估的总体技术架构。", slide: 7, crop: { left: 28, top: 143, width: 1005, height: 562 }, cover: true },
  { slug: "amr-backdoor-attack-defense", key: "prototype-workflow", title: "系统原型模块流程", caption: "系统原型覆盖中毒信号生成、触发器隐蔽性评估、模型训练、防御修复与结果反馈。", slide: 8, crop: { left: 5, top: 112, width: 710, height: 525 } },
  { slug: "amr-backdoor-attack-defense", key: "prototype-ui", title: "模型后门训练与评估界面", caption: "系统原型的攻击参数配置、训练监控和中毒模型评估页面。", slide: 9, crop: { left: 40, top: 100, width: 1190, height: 555 } },
  { slug: "cross-modal-topology-restoration", key: "topology-demo", title: "拓扑节点恢复原型", caption: "跨模态拓扑还原原型的图结构可视化与节点恢复结果展示。", slide: 11, crop: { left: 560, top: 92, width: 705, height: 380 } },
  { slug: "cross-modal-topology-restoration", key: "topology-architecture", title: "跨模态拓扑还原架构", caption: "拓扑筛选、告警语义编码、CrossModal 融合、节点恢复与链路预测的模块关系。", slide: 12, crop: { left: 575, top: 96, width: 695, height: 580 }, cover: true },
  { slug: "field-vision-compliance-detection", key: "helmet-module", title: "安全帽近电模块检测", caption: "安全帽近电模块目标检测效果，展示不同安全帽结构下的定位结果。", slide: 13, crop: { left: 110, top: 356, width: 435, height: 348 }, cover: true },
  { slug: "field-vision-compliance-detection", key: "fiber-box-door", title: "分纤箱门检测", caption: "真实装维现场中的分纤箱门目标检测效果。", slide: 13, crop: { left: 827, top: 356, width: 293, height: 348 } },
  { slug: "interprovincial-traffic-agent", key: "agent-ui", title: "流量结算智能体执行界面", caption: "智能体识别任务并调用数据汇总工具的执行过程；裁切时已排除账号配置和客户明细区域。", slide: 14, crop: { left: 220, top: 180, width: 970, height: 330 }, cover: true },
];

function argument(name: string) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function chunks(text: string, size = 1200) {
  const result: string[] = [];
  for (let index = 0; index < text.length; index += size) result.push(text.slice(index, index + size));
  return result.filter(Boolean);
}

async function main() {
  const slidesDir = path.resolve(argument("--slides-dir") ?? ".runtime/profile-source-import/template-inspect/source-slides");
  const outputDir = path.resolve(argument("--output-dir") ?? ".runtime/project-visuals/crops");
  const prepareOnly = process.argv.includes("--prepare-only");
  await mkdir(outputDir, { recursive: true });
  const prepared = new Map<string, { config: Visual; file: string; buffer: Buffer }[]>();
  for (const config of visuals) {
    const source = path.join(slidesDir, `source-slide-${String(config.slide).padStart(2, "0")}.png`);
    const buffer = await sharp(source).extract(config.crop).png({ compressionLevel: 9 }).toBuffer();
    const file = path.join(outputDir, `${config.slug}--${config.key}.png`);
    await writeFile(file, buffer);
    const group = prepared.get(config.slug) ?? [];
    group.push({ config, file, buffer });
    prepared.set(config.slug, group);
  }
  await writeFile(path.join(path.dirname(outputDir), "source-notes.txt"), visuals.map((item) => `${item.slug}/${item.key}: PPT slide ${item.slide}, crop ${JSON.stringify(item.crop)}`).join("\n") + "\n", "utf8");
  if (prepareOnly) {
    console.log(JSON.stringify({ ok: true, prepared: visuals.length, outputDir }));
    return;
  }

  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool);
  const mediaRoot = path.resolve(process.env.MEDIA_ROOT ?? "data/media");
  const [existingAlbum] = await db.select({ id: albums.id }).from(albums).where(eq(albums.title, "项目案例图集")).limit(1);
  const albumId = existingAlbum?.id ?? (await db.insert(albums).values({ title: "项目案例图集", description: "来自个人项目汇报材料的系统架构、原型界面与检测效果图。", visibility: "public" }).returning({ id: albums.id }))[0].id;
  const projectVisuals = new Map<string, Array<{ originalAssetId: string; thumbnailAssetId: string; caption: string; cover: boolean }>>();

  for (const [slug, items] of prepared) {
    for (const [index, item] of items.entries()) {
      const originalMetadata = await sharp(item.buffer).metadata();
      const thumbnail = await sharp(item.buffer).resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
      const thumbnailMetadata = await sharp(thumbnail).metadata();
      const originalKey = `project/${slug}/${item.config.key}.png`;
      const thumbnailKey = `project/${slug}/${item.config.key}-thumb.webp`;
      for (const [key, data] of [[originalKey, item.buffer], [thumbnailKey, thumbnail]] as const) {
        const target = path.join(mediaRoot, key);
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, data);
      }
      const [originalAsset] = await db.insert(mediaAssets).values({ storageKey: originalKey, mimeType: "image/png", byteSize: item.buffer.byteLength, width: originalMetadata.width, height: originalMetadata.height, sha256: createHash("sha256").update(item.buffer).digest("hex"), processingStatus: "ready" })
        .onConflictDoUpdate({ target: mediaAssets.storageKey, set: { mimeType: "image/png", byteSize: item.buffer.byteLength, width: originalMetadata.width, height: originalMetadata.height, sha256: createHash("sha256").update(item.buffer).digest("hex"), processingStatus: "ready" } }).returning({ id: mediaAssets.id });
      const [thumbnailAsset] = await db.insert(mediaAssets).values({ storageKey: thumbnailKey, mimeType: "image/webp", byteSize: thumbnail.byteLength, width: thumbnailMetadata.width, height: thumbnailMetadata.height, processingStatus: "ready" })
        .onConflictDoUpdate({ target: mediaAssets.storageKey, set: { mimeType: "image/webp", byteSize: thumbnail.byteLength, width: thumbnailMetadata.width, height: thumbnailMetadata.height, processingStatus: "ready" } }).returning({ id: mediaAssets.id });
      const [existingPhoto] = await db.select({ id: photos.id }).from(photos).where(eq(photos.originalAssetId, originalAsset.id)).limit(1);
      const photoRecord = { albumId, thumbnailAssetId: thumbnailAsset.id, title: item.config.title, description: item.config.caption, visibility: "public" as const, sortOrder: visuals.indexOf(item.config), metadata: { sourceType: "presentation", sourceSlide: item.config.slide, projectSlug: slug, crop: item.config.crop } };
      if (existingPhoto) await db.update(photos).set(photoRecord).where(eq(photos.id, existingPhoto.id));
      else await db.insert(photos).values({ ...photoRecord, originalAssetId: originalAsset.id });
      const group = projectVisuals.get(slug) ?? [];
      group.push({ originalAssetId: originalAsset.id, thumbnailAssetId: thumbnailAsset.id, caption: item.config.caption, cover: Boolean(item.config.cover) });
      projectVisuals.set(slug, group);
      if (index === 0 && !existingAlbum) await db.update(albums).set({ coverAssetId: thumbnailAsset.id, updatedAt: new Date() }).where(eq(albums.id, albumId));
    }
  }

  for (const [slug, items] of projectVisuals) {
    const [project] = await db.select().from(projects).where(eq(projects.slug, slug)).limit(1);
    if (!project) throw new Error(`Project not found: ${slug}`);
    const cleanBody = project.body.replace(/\n*<!-- project-visuals:start -->[\s\S]*?<!-- project-visuals:end -->\s*/g, "").trim();
    const visualSection = ["<!-- project-visuals:start -->", "## 项目图解", ...items.flatMap((item) => ["", `![${item.caption}](/api/media/${item.originalAssetId})`]), "<!-- project-visuals:end -->"].join("\n");
    const body = `${cleanBody}\n\n${visualSection}`;
    const coverAssetId = items.find((item) => item.cover)?.thumbnailAssetId ?? items[0].thumbnailAssetId;
    const now = new Date();
    await db.update(projects).set({ body, coverAssetId, updatedAt: now }).where(eq(projects.id, project.id));
    await db.delete(knowledgeDocuments).where(and(eq(knowledgeDocuments.sourceType, "project"), eq(knowledgeDocuments.sourceId, project.id)));
    const pieces = chunks(`${project.title}\n${project.shortDescription}\n${body}`);
    const [document] = await db.insert(knowledgeDocuments).values({ sourceType: "project", sourceId: project.id, title: project.title, visibility: "public", aiScope: "public", syncStatus: "ready", sourceUpdatedAt: now, syncedAt: now }).returning({ id: knowledgeDocuments.id });
    await db.insert(knowledgeChunks).values(pieces.map((content, index) => ({ documentId: document.id, chunkIndex: index, content, metadata: { sourceType: "project", sourceId: project.id, slug: project.slug, title: project.title } })));
  }
  console.log(JSON.stringify({ ok: true, imported: visuals.length, projects: projectVisuals.size, albumId }));
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
