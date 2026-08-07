# WebOfXu

WebOfXu 是一个面向个人长期使用的数字空间：对外提供简历、项目与 AI 问答，对内提供日记、照片、内容管理和知识库。

项目当前处于可运行 MVP 的核心产品完善阶段。公开门户、所有者后台、日记、项目、相册、个人资料和公开 AI 基础链路已经接通。正式应用使用 Next.js 16、React 19、TypeScript 与 Tailwind CSS 4；原型保留在 `prototype/` 中作为设计对照。

## 本地开发

需要 Node.js 20.9 或更高版本与 pnpm：

```powershell
pnpm install
pnpm dev
```

默认访问 `http://localhost:3000`。登录后可在 `/owner/profile` 维护首页、简历与关于页使用的个人资料。

## 本地数据库与所有者账号

启动 Docker Desktop 后执行：

```powershell
docker compose up -d
pnpm auth:migrate
pnpm db:migrate
pnpm owner:create
```

`owner:create` 读取 `.env` 中的 `OWNER_EMAIL`、`OWNER_PASSWORD` 和 `OWNER_NAME`，仅用于首次创建管理员。正式环境请替换 `.env` 中的密钥、数据库密码和管理员密码；不要将 `.env` 提交到版本库。

内容数据库迁移位于 `drizzle/`。认证表由 Better Auth 的迁移命令生成。Docker 引擎不可用时生产构建仍可完成，但运行中的公开动态页面、登录及私人数据需要数据库启动后才能使用。

## 产品文档

- [产品需求文档](docs/PRD.md)
- [版本路线与验收计划](docs/ROADMAP.md)
- [体验与界面规范](docs/UX_SPEC.md)
- [技术架构基线](docs/ARCHITECTURE.md)
- [可浏览体验原型](prototype/index.html)
