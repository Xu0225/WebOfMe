import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { knowledgeChunks, knowledgeDocuments, profiles, projectNotes, projects } from "../src/modules/content/schema";

const projectSources = [
  {
    slug: "cross-modal-topology-restoration",
    title: "基于拓扑与告警的跨模态网络拓扑还原",
    shortDescription: "融合 GAT、GraphSAGE 与告警文本语义，预测网络故障导致的缺失节点和潜在链路。",
    tags: ["GNN", "CrossModal Attention", "GraphSAGE", "Network AI"],
    featured: 1,
    sortOrder: 0,
    publishedAt: new Date("2025-09-01T00:00:00+08:00"),
    body: [
      "## 项目背景",
      "无线与传输网络设备故障可能造成拓扑结构缺失，故障定位长期依赖人工排查。项目以现有拓扑关系和告警文本为两类互补信号，探索缺失节点还原与潜在链路预测，帮助运维人员更快缩小故障范围。",
      "## 我的工作",
      "我负责跨模态技术方案设计与原型实现，完成拓扑筛选、告警聚合、数据集构建、模型训练、指标评估和结果可视化。结构分支使用 GAT / GraphSAGE 建模网络关系，文本分支使用 all-MiniLM-L6-v2 将告警编码为 384 维语义向量。",
      "核心融合模块以结构特征作为 Query、告警语义作为 Key / Value，通过 CrossModal Attention 增强节点表征。节点恢复模型使用交叉熵和类别不平衡权重训练；链路预测模型使用正负边对与 BCE Loss，并结合 Transformer 解码。",
      "## 结果与复盘",
      "节点恢复任务取得 0.942 的 F1 分数，表现稳定；链路预测成功率为 0.725，说明在复杂拓扑下仍需结合规则专家系统、改进负采样与图结构先验。项目形成了从数据生成、训练评估到图结构可视化的完整工具链。",
    ].join("\n\n"),
  },
  {
    slug: "interprovincial-traffic-agent",
    title: "跨省流量结算研判智能体",
    shortDescription: "将流量采集、客户匹配、地市汇总、趋势分析与日报推送串成可执行的智能体工作流。",
    tags: ["Qwen", "LangChain", "Streamlit", "Data Agent"],
    featured: 1,
    sortOrder: 1,
    publishedAt: new Date("2025-12-01T00:00:00+08:00"),
    body: [
      "## 业务目标",
      "跨省流量结算研判涉及多个数据源、客户名称映射、地市口径汇总和重复报表制作。项目把这些步骤编排为可追踪的自动化工作流，降低人工整理成本，并让重点客户趋势能够持续更新。",
      "## 工作流设计",
      "流程依次完成流量数据爬取、本地持久化、客户自动匹配、分地市流量汇总、客户业务趋势可视化和日报自动推送。智能体可以根据任务识别结果调用数据汇总、邮件生成、重点客户分析和日报生成等工具。",
      "## 技术实现",
      "原型以 Qwen-32B 和 LangChain 负责任务理解与工具编排，使用 Scrapy 获取数据、MySQL 保存业务记录、Pandas 完成清洗与聚合、Streamlit 提供交互界面，并通过 SMTP 自动发送日报。项目输出了日报自动化推送和重点客户趋势图自动更新两项可用能力。",
      "## 项目价值",
      "这一项目让我把大模型从问答界面推进到真实的数据任务链路：模型负责理解意图和选择工具，确定性程序负责计算、校验与发送，关键结果仍可回溯到原始数据。",
    ].join("\n\n"),
  },
  {
    slug: "captcha-multiview-anomaly-detection",
    title: "拖拽式验证码异常行为检测",
    shortDescription: "从鼠标行为日志构建多视图特征簇，以半监督学习和 Stacking 提升自动化攻击检测效果。",
    tags: ["XGBoost", "Stacking", "Semi-supervised", "Anomaly Detection"],
    featured: 0,
    sortOrder: 2,
    publishedAt: new Date("2021-03-01T00:00:00+08:00"),
    body: [
      "## 背景",
      "该科研项目面向拖拽式验证码场景中的自动化脚本攻击，基于用户鼠标行为源数据构建异常检测模型，并探索端云协同推理以兼顾检测效果和云端资源消耗。",
      "## 特征与数据",
      "我从原始行为日志中提取时序、轨迹、几何和统计等多视图特征簇，比较多类基础模型，并复现 Self-training、Co-training 等半监督方法，用于缓解标注不足和类别不平衡问题。",
      "## 模型融合",
      "系统以 XGBoost 作为高性能基础检测器，通过 Stacking 汇总不同视图子模型的预测结果。最终异常检测准确率达到 0.94，相比单视图方案提升约 8%。",
      "## 研究产出",
      "项目成果形成论文《A Cloud Endpoint Coordinating CAPTCHA based on Multiview Stacking Ensemble》，发表于 Computers & Security。我的工作覆盖模型对比、半监督实验、相关工作调研及算法与实验部分写作。",
    ].join("\n\n"),
  },
  {
    slug: "amr-backdoor-attack-defense",
    title: "自动调制识别模型的后门攻防研究",
    shortDescription: "围绕无线 IQ 信号构建多模态调制识别、后门攻击、多阶段防御评估与系统原型。",
    tags: ["AMR", "Adversarial ML", "PyTorch", "Model Security"],
    featured: 0,
    sortOrder: 3,
    publishedAt: new Date("2023-04-01T00:00:00+08:00"),
    body: [
      "## 研究问题",
      "项目基于 RML2016A 等无线 IQ 信号数据，研究自动调制识别模型在对抗攻击和后门攻击下的安全性，并比较不同信号表征对识别性能与鲁棒性的影响。",
      "## 模型与攻击",
      "我实现并评估 XGBoost、LightGBM、VTCNN、VGG、AlexNet 等调制识别模型，完成 FGSM、PGD、UAP、CW 等对抗攻击实验，并基于不同触发器构造 BadNet 后门攻击模式。",
      "## 防御与评估",
      "防御侧实现 TSNE+CLF、Spectral Signature、STRIP、Neural Cleanse 等方法，从训练数据过滤、触发器隐蔽性分析、模型修复和结果评估多个阶段测试防御能力。系统原型覆盖信号数据生成、模型后门训练、防御评估、隐蔽性分析和 Web 可视化。",
      "## 研究沉淀",
      "项目形成《Evaluating Signal Representations in Automatic Modulation Recognition: Attack and Robustness》论文稿件，并沉淀了可复用的无线信号鲁棒性测试流程。",
    ].join("\n\n"),
  },
  {
    slug: "field-vision-compliance-detection",
    title: "装维场景视觉合规检测",
    shortDescription: "训练安全帽近电模块与分纤箱门检测模型，并部署到移动九天模型能力平台。",
    tags: ["YOLO", "Computer Vision", "Object Detection", "MLOps"],
    featured: 0,
    sortOrder: 4,
    publishedAt: new Date("2025-08-01T00:00:00+08:00"),
    body: [
      "## 应用场景",
      "面向一线装维人员的合规性监测，项目构建安全帽近电模块识别和分纤箱门状态识别两种视觉能力，用图像检测辅助发现现场风险与操作问题。",
      "## 数据与训练",
      "客响中心组织各地市开展图片标注培训并集中采集数据。分纤箱检测数据集中有标签样本 1125 / 1317，安全帽近电模块检测数据集中有标签样本 723 / 1650。项目基于开源 YOLO 系列算法完成训练和迭代。",
      "## 落地结果",
      "两类模型准确率约 90%，最终输出为可调用的模型能力并上架移动九天模型能力平台，实现从数据标注、模型训练到业务平台部署的完整闭环。",
    ].join("\n\n"),
  },
  {
    slug: "transformer-current-drop-detection",
    title: "配电变压器电流骤降故障检测",
    shortDescription: "结合特征工程、样本增强与多类机器学习模型，识别配电变压器电流骤降异常。",
    tags: ["XGBoost", "Bi-LSTM", "Feature Engineering", "Power Grid"],
    featured: 0,
    sortOrder: 5,
    publishedAt: new Date("2022-09-01T00:00:00+08:00"),
    body: [
      "## 项目背景",
      "项目基于电网合作方提供的电力数据分析配电变压器电流骤降点，通过数据挖掘和特征工程构建稳定、可解释的电流特征，并训练异常检测模型。",
      "## 我的工作",
      "我负责电力数据清洗、骤降点分析和高可用特征构建，并实现 XGBoost、CART、GBDT 等机器学习模型，以及 Bi-LSTM、Attention-RBF、CNN 等深度学习模型，用统一实验流程比较检测效果。",
      "## 项目成果",
      "实验进一步引入样本增强和特征工程，形成论文《基于样本增强和特征工程的变压器电流骤降故障检测方法》，发表于 MDPI 旗下 EI 期刊。",
    ].join("\n\n"),
  },
];

function chunks(text: string, size = 1200) {
  const result: string[] = [];
  for (let index = 0; index < text.length; index += size) result.push(text.slice(index, index + size));
  return result.filter(Boolean);
}

async function main() {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool);
  const now = new Date();
  const [existingProfile] = await db.select({ id: profiles.id }).from(profiles).limit(1);
  const profileRecord = {
    displayName: "翟旭",
    headline: "AI 算法工程师，专注智能体、图学习与可信机器学习。",
    summary: "南京大学软件工程硕士，拥有科研建模、网络智能运维与 AI 解决方案实践。关注如何把机器学习、大模型与真实业务流程结合，构建可评估、可落地、可持续迭代的智能系统。",
    city: "苏州",
    availability: "FOCUSING ON AI, DATA & INTELLIGENT SYSTEMS",
    about: "我是一名以数据和模型为工具、以真实问题为导向的 AI 从业者。研究生阶段主要关注异常检测、自动调制识别安全、对抗攻击与后门防御；进入中国移动后，工作重心逐步延伸到图神经网络、计算机视觉、大模型智能体和 AI 解决方案。\n\n我习惯从业务目标出发拆解数据、特征、模型、评估和部署链路。做模型时不仅关注离线指标，也关注数据口径、类别不平衡、结果可解释性、工具调用边界和上线后的可维护性。过去的项目覆盖验证码异常检测、电力故障检测、无线信号模型攻防、网络拓扑还原、装维视觉检测和跨省流量结算智能体。\n\n我曾获国家奖学金、江苏省省级三好学生、华为智能基座奖学金和数字中国智能系统竞赛全国一等奖；发表 SCI 二区 / CCF-B 期刊论文 1 篇、EI 会议论文 3 篇，并参与软件著作权申请。长期希望继续在 AI、数据智能与复杂工业/网络系统交叉方向积累，把研究方法转化为稳定可用的产品能力。",
    focusAreas: ["大模型智能体与 RAG 工具调用", "图神经网络与跨模态学习", "可信机器学习与模型安全", "数据挖掘、异常检测与工业智能"],
    skills: [
      { category: "大模型与智能体", items: ["LangChain", "RAG", "MCP 工具调用", "Qwen", "Streamlit", "LoRA / Q-LoRA"] },
      { category: "机器学习与深度学习", items: ["PyTorch", "TensorFlow", "Scikit-learn", "XGBoost", "CNN / RNN", "GNN"] },
      { category: "模型安全与多模态", items: ["对抗攻击", "后门攻防", "异常检测", "多模态融合", "集成学习", "计算机视觉"] },
      { category: "数据与工程", items: ["Pandas", "NumPy", "MySQL", "Django", "Scrapy", "Linux / Git"] },
    ],
    experiences: [
      { time: "2025.11 - 2026.01", role: "AI 解决方案经理", organization: "中国移动苏州分公司 · 政企 AI 中心", description: "面向政企业务梳理 AI 场景与交付路径，推进智能体和数据分析能力与真实业务流程结合。" },
      { time: "2025.06 - 2025.10", role: "AI 算法开发", organization: "中国移动江苏省公司 · 网络部 AI 技术组", description: "参与跨模态网络拓扑还原、装维视觉检测等项目，覆盖数据处理、模型设计、评估与平台部署。" },
      { time: "2024.07 - 2025.05", role: "IT 技术支持", organization: "中国移动长三角（苏州）数据中心 · 网络运维组", description: "参与数据中心网络运维与技术支持，积累运营商网络、故障定位和生产系统协作经验。" },
    ],
    educations: [
      { time: "2022.09 - 2024.07", school: "南京大学", program: "软件工程硕士 · 软件学院（保研）", description: "研究异常检测、软件测试与无线信号模型安全；参与论文研究与系统原型开发。" },
      { time: "2018.09 - 2022.07", school: "南京邮电大学", program: "智能科学与技术本科 · 人工智能学院", description: "专业排名 1 / 72 获外校保研资格；获国家奖学金、省级三好学生等荣誉。" },
    ],
    updatedAt: now,
  };
  let profileId: string;
  if (existingProfile) {
    await db.update(profiles).set(profileRecord).where(eq(profiles.id, existingProfile.id));
    profileId = existingProfile.id;
  } else {
    const [created] = await db.insert(profiles).values(profileRecord).returning({ id: profiles.id });
    profileId = created.id;
  }

  const importedProjectIds: string[] = [];
  for (const source of projectSources) {
    const [existingProject] = await db.select({ body: projects.body }).from(projects).where(eq(projects.slug, source.slug)).limit(1);
    const visualSection = existingProject?.body.match(/<!-- project-visuals:start -->[\s\S]*?<!-- project-visuals:end -->/)?.[0];
    const enrichedSource = { ...source, body: visualSection ? `${source.body}\n\n${visualSection}` : source.body };
    const [project] = await db.insert(projects).values({ ...enrichedSource, status: "published", visibility: "public", aiScope: "public", updatedAt: now })
      .onConflictDoUpdate({ target: projects.slug, set: { ...enrichedSource, status: "published", visibility: "public", aiScope: "public", updatedAt: now } })
      .returning({ id: projects.id, title: projects.title, slug: projects.slug, shortDescription: projects.shortDescription, body: projects.body, updatedAt: projects.updatedAt });
    importedProjectIds.push(project.id);
    const noteBody = "资料来源：个人简历《翟旭-南京大学》与 2026-06-23 面试汇报材料。公开描述已去除电话、出生年月、详细住址等敏感信息，并区分已完成成果与未来规划。";
    const [existingNote] = await db.select({ id: projectNotes.id }).from(projectNotes).where(and(eq(projectNotes.projectId, project.id), eq(projectNotes.body, noteBody))).limit(1);
    if (!existingNote) await db.insert(projectNotes).values({ projectId: project.id, body: noteBody });
    await db.delete(knowledgeDocuments).where(and(eq(knowledgeDocuments.sourceType, "project"), eq(knowledgeDocuments.sourceId, project.id)));
    const title = project.title;
    const pieces = chunks(`${title}\n${project.shortDescription}\n${project.body}`);
    const [document] = await db.insert(knowledgeDocuments).values({ sourceType: "project", sourceId: project.id, title, visibility: "public", aiScope: "public", syncStatus: "ready", sourceUpdatedAt: project.updatedAt, syncedAt: now }).returning({ id: knowledgeDocuments.id });
    await db.insert(knowledgeChunks).values(pieces.map((content, index) => ({ documentId: document.id, chunkIndex: index, content, metadata: { sourceType: "project", sourceId: project.id, slug: project.slug, title } })));
  }

  await db.update(projects).set({ featured: 0, sortOrder: 10, updatedAt: now }).where(eq(projects.slug, "webofme"));
  await db.delete(knowledgeDocuments).where(and(eq(knowledgeDocuments.sourceType, "profile"), eq(knowledgeDocuments.sourceId, profileId)));
  const profileText = ["翟旭的个人履历", profileRecord.headline, profileRecord.summary, profileRecord.about, ...profileRecord.focusAreas, ...profileRecord.skills.flatMap((group) => [group.category, ...group.items]), ...profileRecord.experiences.flatMap((item) => [item.time, item.role, item.organization, item.description]), ...profileRecord.educations.flatMap((item) => [item.time, item.school, item.program, item.description])].join("\n");
  const [profileDocument] = await db.insert(knowledgeDocuments).values({ sourceType: "profile", sourceId: profileId, title: "翟旭的个人履历", visibility: "public", aiScope: "public", syncStatus: "ready", sourceUpdatedAt: now, syncedAt: now }).returning({ id: knowledgeDocuments.id });
  await db.insert(knowledgeChunks).values(chunks(profileText).map((content, index) => ({ documentId: profileDocument.id, chunkIndex: index, content, metadata: { sourceType: "profile", sourceId: profileId, title: "翟旭的个人履历" } })));

  console.log(JSON.stringify({ ok: true, profileId, importedProjects: importedProjectIds.length }));
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
