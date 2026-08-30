# Web of Me 技术架构基线

> 状态：设计基线，不代表已实现  
> 更新日期：2026-08-07

## 1. 架构目标

- 第一版以低运维成本在局域网稳定运行。
- 后期不重写核心业务即可安全开放互联网。
- 内容、媒体、AI 和任务模块具有清晰边界。
- 支持更换主题、模型供应商和存储后端。
- 允许按真实需求渐进拆分服务。

## 2. 推荐技术栈

- Web/BFF：Next.js + TypeScript。
- UI：React、Tailwind CSS、Radix/shadcn 风格的可访问组件。
- 数据库：PostgreSQL。
- ORM：Drizzle ORM。
- 向量检索：PostgreSQL + pgvector。
- 认证：服务端会话，单所有者账号；后续增加 Passkey/TOTP。
- 内容：Markdown 为主要正文格式，服务端安全渲染。
- 媒体：首版本地持久化目录，通过 Storage Adapter 访问。
- 任务：首版数据库任务表 + Worker 进程；接口预留迁移到队列。
- 入口：Caddy 反向代理与 HTTPS。
- 部署：Docker Compose。

## 3. 模块边界

```text
apps/web
  Public Portal
  Owner Console
  BFF / HTTP API

modules
  identity       登录、会话、安全事件
  profile        资料、经历、技能、关于我
  projects       项目、项目媒体、私人项目笔记
  diary          日记、版本、归档、回收站
  media          相册、照片、资源权限、缩略图
  knowledge      文档、切片、索引任务、检索
  ai             对话编排、模型 Provider、引用
  appearance     主题偏好、站点显示设置
  operations     备份、健康检查、任务状态

infrastructure
  database
  storage
  jobs
  observability
```

约束：

- 模块只通过公开应用服务或领域事件交互。
- 只有所属模块可以写其数据表。
- AI 不直接读取项目、日记或资料表，只查询知识模块。
- 媒体文件只能通过媒体模块解析访问权限。
- HTTP 路由不直接包含业务规则。

## 4. 主要运行流

### 4.1 发布与索引

```text
所有者发布内容
→ 内容模块验证并提交事务
→ 写入 Outbox 领域事件
→ Worker 消费 content.published
→ 知识模块生成文档和切片
→ 嵌入 Provider 生成向量
→ 更新索引状态
```

撤回、改为私密或删除时使用同样的可靠事件流程移除公开索引。

### 4.2 公开 AI

```text
访客问题
→ 限流与输入校验
→ 生成查询向量
→ 知识模块按 public + public 过滤检索
→ 对话编排组合最小上下文
→ 云模型流式生成
→ 验证并输出引用
```

检索不到有效片段时不调用或限制调用生成模型，返回边界明确的无答案结果。

### 4.3 私密媒体

```text
浏览器请求媒体资源
→ 服务端解析资源 ID
→ 查询资源与父内容权限
→ 验证当前会话
→ 返回受控文件响应
```

公开缩略图可使用独立缓存策略；私密响应禁止进入共享缓存。

## 5. 数据模型草案

所有业务表包含 `id`、`created_at`、`updated_at`。面向 URL 的公开对象另有不可枚举的 `slug` 或公开 ID。

### 5.1 身份

- `users`：唯一所有者、密码摘要、状态、最后登录时间。
- `sessions`：会话摘要、过期时间、设备信息。
- `security_events`：登录失败、退出、密码和强认证事件。

### 5.2 资料

- `profiles`：姓名、标题、摘要、头像、状态和联系方式策略。
- `experiences`、`educations`：时间段、机构、角色、描述和排序。
- `skills`：分类、名称、展示级别和排序。
- `timeline_items`、`social_links`。

### 5.3 内容

- `projects`：公开正文、状态、可见性、AI 范围、精选和排序。
- `project_notes`：与项目关联但独立权限的私人笔记。
- `diary_entries`：标题、Markdown、记录日期、心情、状态和删除时间。
- `diary_revisions`：必要的历史版本或恢复快照。
- `tags`、`tag_relations`：跨内容分类但不承载权限。

### 5.4 媒体

- `media_assets`：存储键、MIME、尺寸、哈希、大小和处理状态。
- `albums`：名称、描述、封面、可见性和日期范围。
- `photos`：原图资源、缩略图资源、相册、元数据和可见性。

### 5.5 知识与 AI

- `knowledge_documents`：来源模块、来源 ID、权限、内容摘要和同步状态。
- `knowledge_chunks`：文档 ID、片段文本、顺序、向量和元数据。
- `index_jobs`：任务状态、尝试次数和错误摘要。
- `conversations`、`messages`：最小化保存的会话数据与引用。

### 5.6 系统

- `user_preferences`：主题、语言和密度。
- `system_settings`：非敏感站点配置；密钥仅保存引用或加密值。
- `outbox_events`：可靠领域事件。
- `backup_records`：备份时间、范围、位置、校验和与结果。

## 6. API 约定

- 公开读取与私人管理 API 分组，但二者都在服务端实施授权。
- 使用稳定错误代码和用户可理解的错误消息。
- 所有列表分页；管理端搜索使用服务端过滤。
- 写操作支持幂等键的场景：上传、发布、索引和备份。
- 删除默认软删除；永久删除使用独立端点和再次确认。
- 对外不暴露数据库自增序号。

## 7. 模型与存储适配器

### 7.1 Model Provider

接口至少包括：

- `streamChat(messages, options)`。
- `embed(texts, options)`。
- `healthCheck()`。
- 统一用量、限流与错误模型。

### 7.2 Storage Adapter

接口至少包括：

- 保存、读取、删除对象。
- 获取元数据和流。
- 生成受控访问响应或短期签名 URL。
- 本地磁盘和 S3 兼容实现使用相同对象键规则。

### 7.3 Job Queue

- 发布任务、声明任务、成功、失败和重试。
- 支持幂等任务键。
- 首版可用数据库行锁实现，不将任务生命周期绑死在请求进程中。

## 8. 安全基线

- 密码使用 Argon2id 或平台认可的等效算法。
- 服务端会话令牌只存摘要，并支持主动失效。
- 所有权限判断使用服务端领域策略。
- Markdown 经过安全白名单渲染。
- 上传进行 MIME、魔数、大小、尺寸和文件名处理。
- 数据库使用最小权限账号。
- 生产环境设置 CSP、HSTS、`X-Content-Type-Options` 等响应头。
- AI、登录、上传和高成本搜索分别限流。
- 日志进行结构化脱敏。

## 9. 部署拓扑

### 9.1 MVP

```text
Caddy
  └─ Web/BFF
       ├─ PostgreSQL + pgvector
       ├─ Media volume
       ├─ Worker
       └─ Cloud model APIs
```

Web 与 Worker 可以来自同一代码库和镜像，但使用不同启动命令。

### 9.2 后续拆分

当出现独立扩缩容或隔离需求时，依次考虑拆分 Worker、AI、Knowledge 和 Media。服务拆分后，每个服务拥有自己的写模型；跨服务查询通过 API 或事件投影实现。

## 10. 工程质量门槛

- TypeScript 严格模式。
- 数据库迁移可前进执行，生产升级前备份。
- 单元测试覆盖权限策略、内容状态机和引用逻辑。
- 集成测试覆盖发布/撤回索引、私人媒体和会话。
- 端到端测试覆盖公开浏览、登录、日记、照片和 AI 边界。
- CI 执行类型检查、格式检查、测试和生产构建。
- 关键依赖版本固定并建立升级策略。

## 11. 技术阶段待决策

- 具体云端模型及兼容 API 协议。
- 富文本编辑器实现；默认优先 Markdown 原文可控的方案。
- 照片元数据是否读取 EXIF，以及默认保留/清除策略。
- 本地 HTTPS 与本地域名解析方式。
- 公网入口是否使用 CDN/WAF、安全隧道或自建反向代理。
