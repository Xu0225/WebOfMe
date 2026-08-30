<div align="center">
  <img src="./src/app/icon.svg" width="96" alt="Web of Me logo" />

  <h1>Web of Me ✦</h1>

  <p><strong>把公开表达、私人记录与个人知识，装进同一片数字宇宙。</strong></p>
  <p>它既是网站，也是日记本、影像柜、知识库，以及一位了解“我”的 AI。</p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 6" />
    <img src="https://img.shields.io/badge/PostgreSQL-pgvector-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL and pgvector" />
  </p>

  <p>
    <a href="#-快速启动">快速启动</a> ·
    <a href="#-功能星图">功能星图</a> ·
    <a href="#-技术栈">技术栈</a> ·
    <a href="#-项目文档">项目文档</a>
  </p>
</div>

---

> **Web of Me 不是“又一个个人主页”。** 公开的一面用来介绍我，私密的一面用来保存我，而 AI 负责在被允许的知识范围内理解我。🌌

<p align="center">
  <img src="./prototype/web-of-me-desktop.png" width="100%" alt="Web of Me 公开首页桌面端预览" />
</p>

## ✨ 为什么做它

社交平台擅长记录片段，笔记软件擅长储存文字，作品集擅长展示结果——但它们很少真正属于同一个人。

Web of Me 想把这些东西重新放回一个由自己掌控的空间：访客可以认识“公开的我”，而日记、照片、视频与私人知识仍然只属于所有者。它是一座不断生长的个人数字花园，也是一份可以长期维护、备份和迁移的数字资产。

## 🪐 功能星图

| 星球 | 能力 | 当前体验 |
| --- | --- | --- |
| 🌐 **公开门户** | 首页、简历、项目与关于页面 | 统一视觉语言，支持响应式浏览 |
| 🧠 **Ask My AI** | 基于公开知识回答访客问题 | 流式回答、引用来源、严格区分公开与私密知识 |
| ✍️ **私人日记** | 所见即所得的 Markdown 写作 | 输入 `##`、列表或引用后即时排版，支持自动保存、历史与回收站 |
| 🗂️ **列表预览** | 左侧选择日记，右侧原位阅读 | 不离开列表即可快速回顾多篇记录 |
| 🖼️ **照片空间** | 相册、标签、说明与权限 | 私密媒体通过服务端鉴权访问 |
| 🎬 **视频收藏** | 视频管理、播放与批量删除 | 可以从视频中自由选取一帧作为封面 |
| 🕸️ **个人知识库** | 文档切片、检索与向量搜索 | PostgreSQL + pgvector 驱动语义检索 |
| 🔐 **所有者控制台** | 内容、身份与安全管理 | Better Auth、Passkey / TOTP 与权限隔离 |
| 📦 **备份与恢复** | 数据与媒体备份、校验和恢复 | 为长期使用和版本回滚而设计 |

## 🖥️ 在不同屏幕上，都还是同一片宇宙

<table>
  <tr>
    <td width="66%" align="center">
      <img src="./prototype/web-of-me-ai.png" alt="Ask My AI 桌面端界面" />
      <br />
      <sub>🧠 Ask My AI：让公开知识变成可以对话的个人档案</sub>
    </td>
    <td width="34%" align="center">
      <img src="./prototype/web-of-me-mobile.png" alt="Web of Me 移动端界面" />
      <br />
      <sub>📱 Mobile：从桌面一路收进掌心</sub>
    </td>
  </tr>
</table>

## 🧭 两个世界，一套系统

| 对访客开放的世界 ☀️ | 只属于所有者的世界 🌙 |
| --- | --- |
| 个人介绍、履历与项目 | 私人日记与写作历史 |
| 公开照片与内容 | 私密照片、视频与收藏 |
| Ask My AI 与公开知识 | 内容管理、知识维护与数据导出 |
| 适合分享的个人链接 | 登录、安全设置与备份恢复 |

```mermaid
flowchart LR
    Visitor[访客 👋] --> Public[公开门户]
    Owner[所有者 🔐] --> Console[私人控制台]
    Public --> App[Next.js 应用]
    Console --> App
    App --> DB[(PostgreSQL + pgvector)]
    App --> Media[本地媒体存储]
    App --> AI[AI Provider]
    DB --> Search[语义检索]
    Search --> AI
```

## 🧰 技术栈

| 层级 | 选择 |
| --- | --- |
| **Web** | Next.js 16 · React 19 · TypeScript 6 · Tailwind CSS 4 |
| **Editor** | Tiptap 3 · Markdown 输入规则 · React Markdown |
| **Data** | PostgreSQL · pgvector · Drizzle ORM |
| **Auth** | Better Auth · Passkey · TOTP |
| **Media** | Sharp · FFmpeg · 私密流式传输 |
| **Quality** | ESLint · TypeScript · Vitest · Playwright |
| **Runtime** | Node.js 20.9+ · pnpm 11 · Docker Compose |

## 🚀 快速启动

### 1. 准备环境

- Node.js `20.9+`
- pnpm `11+`
- Docker Desktop，或已启用 `pgvector` 的 PostgreSQL

### 2. 把宇宙搬到本地

```powershell
git clone https://github.com/Xu0225/WebOfMe.git
cd WebOfMe
pnpm install
Copy-Item .env.example .env
```

打开 `.env`，设置数据库、认证密钥和首次创建所有者所需的 `OWNER_EMAIL`、`OWNER_PASSWORD`、`OWNER_NAME`。

### 2.5 让它成为你的名字

`Me` 是可配置的。将 `.env` 中的下列值换成自己的名字，再重启开发服务器（生产环境请在构建前设置）：

```dotenv
NEXT_PUBLIC_SITE_OWNER_NAME=Alice
```

这样页面标题、导航字标、登录页、Passkey 和双因素认证器都会显示为 **Web of Alice**。未设置时会回退为 **Web of Me**。

### 3. 启动数据库与应用

```powershell
docker compose up -d
pnpm auth:migrate
pnpm db:migrate
pnpm owner:create
pnpm dev
```

然后访问 **[http://localhost:3000](http://localhost:3000)**。公开门户在这里，登录后即可进入所有者空间。

Windows 用户也可以双击根目录的 `start-webofme.cmd`。它会依次启动 Docker、PostgreSQL 和开发服务器，并在终端显示本机与 Wi-Fi 访问地址。默认使用 `D:\DockerRuntimeLocal` 作为隔离的 Docker 运行目录；没有 D 盘时会自动使用当前用户目录中的独立运行目录。

> [!IMPORTANT]
> `.env`、`data/`、`backups/` 与运行时媒体均不应提交到 Git。公开仓库保存程序，私人生活留在你自己的设备与数据库里。

## 🎛️ 常用指令

| 指令 | 用途 |
| --- | --- |
| `pnpm dev` | 启动本地开发服务器 |
| `pnpm build` | 创建生产构建 |
| `pnpm lint` | 检查代码规范 |
| `pnpm typecheck` | 执行 TypeScript 类型检查 |
| `pnpm db:generate` | 生成 Drizzle 数据库迁移 |
| `pnpm db:migrate` | 应用内容数据库迁移 |
| `pnpm db:studio` | 打开 Drizzle Studio |
| `pnpm owner:create` | 创建首位所有者账号 |
| `pnpm backup:create` | 创建备份 |
| `pnpm backup:verify` | 校验备份完整性 |
| `pnpm release:check` | 执行发布前检查 |

## 🗺️ 目录导航

```text
WebOfMe/
├─ src/app/          # 页面、布局与 Route Handlers
├─ src/components/   # UI 与业务组件
├─ src/lib/          # 数据、认证、AI、媒体与通用能力
├─ drizzle/          # 数据库迁移
├─ scripts/          # 初始化、备份和维护脚本
├─ docs/             # 产品、体验、架构与运维文档
├─ prototype/        # 交互原型与视觉记录
└─ tests/            # 自动化测试
```

## 🛡️ 隐私原则

- **默认私密**：日记和私人媒体不会因为拥有一个公开主页而自动公开。
- **知识分区**：访客 AI 只能检索允许公开的知识，不跨越私人边界。
- **服务端鉴权**：私密媒体不是可猜测的静态公开链接。
- **数据可带走**：备份、恢复与导出能力让内容不被某个平台锁住。
- **仓库与生活分离**：代码可以公开，密钥、数据库和真实媒体永远留在 `.gitignore` 之外。

## 📚 项目文档

- [产品需求文档](./docs/PRD.md) — 为什么做、为谁做、做到什么程度
- [版本路线与验收计划](./docs/ROADMAP.md) — 接下来向哪里生长
- [体验与界面规范](./docs/UX_SPEC.md) — 交互、视觉和响应式约定
- [技术架构基线](./docs/ARCHITECTURE.md) — 模块、数据流与安全边界
- [运维手册](./docs/OPERATIONS.md) — 部署、备份、恢复与日常维护
- [可浏览体验原型](./prototype/index.html) — 在正式实现之外浏览设计方向

## 🌱 仍在生长

Web of Me 目前处于可运行 MVP 的持续完善阶段。这里没有“最终完成”的按钮——日记会增加，知识会更新，界面会迭代，AI 也会随着公开资料一起变得更懂这个人。

如果这个想法也让你心动，欢迎点一颗 ⭐，或者把它 fork 成属于你自己的数字空间。

---

<div align="center">
  <p><strong>Made with curiosity, code, and a suspicious amount of coffee. ☕</strong></p>
  <p>© Web of Me · Keep your memories close, and your data closer.</p>
</div>
