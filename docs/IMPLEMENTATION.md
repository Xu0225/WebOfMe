# 当前实现状态

> 更新日期：2026-08-07

## 可扩展主题系统

- 内置 Cyber Obsidian、Midnight Minimal、跟随系统、Spider-Verse、Dark Knight 和 Anime Dream 六套主题。
- 顶部外观菜单可即时切换主题，选择会保存在当前浏览器中。
- 支持填写 HTTPS 图片地址或 `/public` 目录下的站内路径作为自定义背景，并可随时清除。
- 支持通过 `?theme=spider`、`?theme=knight`、`?theme=anime` 等参数临时预览和分享主题，不覆盖浏览器内已保存的选择。
- 新主题统一登记在 `src/lib/themes.ts`，便于继续增加节日、游戏、影视或个人摄影风格。

## 已完成

- Next.js 16.3.0、React 19.2.8、TypeScript 6.0.3、Tailwind CSS 4.3.3 工程骨架。
- 三种主题：Cyber Obsidian、Midnight Minimal、System。
- 首页、项目、简历、关于、公开 AI 演示、404、登录页。
- Better Auth：邮箱密码登录、关闭公开注册、服务端会话验证和登录限流。
- PostgreSQL + pgvector Docker Compose 环境。
- Better Auth 认证表和 Drizzle 内容表已实际迁移。
- 已创建本地所有者账号，并完成真实登录、会话保护和日记写入回归。
- 内容 schema：资料、项目、日记、相册、照片、知识文档和向量片段。
- 日记服务端 CRUD：创建、列表、编辑、移入回收站。
- 项目服务端 CRUD：草稿创建、编辑和列表。
- 日记与项目私人工作区页面。
- 照片上传：类型/大小校验、原图和 WebP 缩略图生成、本地 Storage Adapter。
- 私密媒体接口：服务端会话校验、禁止共享缓存和 MIME 安全响应头。
- 公开知识库索引动作、OpenAI-compatible Provider、公开检索接口和 AI 边界提示。
- 项目发布面板、公开项目数据库查询、动态详情页和首页精选项目。
- 项目保存时自动同步或撤回公开知识，完整重建操作可重复执行且不会产生重复文档。
- DeepSeek V4 Flash 已完成真实连通测试，公开问答支持中文关键词检索、可点击引用、失败降级和基础限流。
- Git 仓库已建立，`main` 分支包含可运行基线提交，环境变量、媒体、备份和构建产物均已忽略。
- 个人资料后台：姓名、标题、摘要、关于、城市、公开邮箱、状态、关注方向、技能、经历、教育和社交链接。
- 首页、简历与关于页已经改为从数据库读取个人资料，不再依赖页面硬编码。
- 私人仪表盘显示日记、照片、项目、知识库真实统计与最近内容。
- 日记支持自定义记录时间与标签，回收站和永久删除增加确认提示。
- 日记编辑器支持安全 Markdown 编辑、分栏与预览，已有日记在修改后自动保存并展示编辑、保存和失败重试状态。
- 新建日记会在当前设备保存本机草稿，可手动恢复或清除；日记列表支持最新优先、按月时间线和月历视图。
- 相册支持创建、编辑和删除，上传照片可选择相册，照片可在相册之间移动。
- 项目支持技术标签、仓库/演示链接和安全确认后的永久删除。

## 已验证

- `pnpm typecheck` 通过。
- `pnpm lint` 通过。
- `pnpm build` 通过。
- 公开路由和登录页返回 200。
- 未登录访问 `/owner` 和 `/owner/diary` 会跳转 `/login`。
- 真实登录后可进入私人空间。
- Server Action 创建日记成功，数据库中可查询到记录。
- 移动端无横向溢出。
- 公开项目列表、详情页与 AI 问答完整链路通过真实 HTTP 回归。

## 待完成

- 日记历史版本、标签与心情筛选。
- 照片上传进度、失败重试、EXIF 策略、相册封面和公开相册展示。
- 项目封面、Markdown 安全渲染、发布预览与私人项目笔记。
- 云端 Embedding Provider 与向量检索质量评估；当前使用关键词检索降级方案。
- 自动化权限与端到端测试。
- TOTP/Passkey、HTTPS、备份恢复演练和互联网发布检查。

## 本地运行

```powershell
docker compose up -d
pnpm auth:migrate
pnpm db:migrate
pnpm dev
```

首次创建本地所有者：

```powershell
$env:ALLOW_INITIAL_SIGNUP="true"
pnpm owner:create
```

创建完成后不要在常规运行环境设置 `ALLOW_INITIAL_SIGNUP=true`。公网发布前必须替换 `.env` 中的认证密钥、数据库密码和管理员密码，并启用 HTTPS 与强认证。
