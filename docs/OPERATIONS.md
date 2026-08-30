# Web of Me 局域网运维

## 启动

```powershell
docker compose up -d
pnpm build
pnpm start -- --hostname 0.0.0.0 --port 3104
```

生产进程应由 Windows 服务、任务计划程序或其他进程管理器托管。局域网访问前确认 Windows 防火墙只允许“专用网络”访问 3104 端口。

## 备份

确保 PostgreSQL 容器正在运行，然后执行：

```powershell
pnpm backup:create
```

备份写入 `backups/<UTC 时间>/`，包含：

- `database.sql.gz`：可完整恢复的 PostgreSQL SQL dump。
- `media/`：原图和缩略图。
- `exports/diary.json` 与逐篇 Markdown（含标签、心情和时间等元数据）。
- `exports/projects.json`、`exports/photos.json`。
- `exports/content.json`：资料、项目、私人项目笔记、日记及版本、相册和照片的结构化全集。
- `manifest.json`：每个文件的字节数与 SHA-256，用于完整性核验。

`.env` 和 API Key 不会进入备份。应在密码管理器中单独保管生产配置。

登录私人空间后也可以在“数据导出”页面下载结构化 JSON、日记 Markdown、照片清单，或包含上述内容与所有可用照片原图的便携 ZIP。ZIP 内的 `README.txt` 会列出缺失的媒体文件，适合迁移与日常留档；它不包含认证表、会话与密钥，不能替代完整灾难恢复备份。

## 恢复原则

恢复会覆盖现有数据，因此第一版暂不提供无确认的一键恢复命令。恢复前应停止 Web 服务，并先为当前数据再创建一份备份。

1. 对照 `manifest.json` 验证文件 SHA-256。
2. 解压 `database.sql.gz`，通过容器中的 `psql` 导入。
3. 将备份中的 `media/` 恢复到 `MEDIA_ROOT`。
4. 启动服务，检查登录、日记、照片、项目和知识库。
5. 执行一次知识库“重新同步”。

互联网发布前必须实际完成一次隔离环境恢复演练。

先校验备份（不会修改任何数据）：

```powershell
pnpm backup:verify backups/<UTC 时间>
```

恢复工具强制要求目标数据库不同于当前 `DATABASE_URL`，媒体目标必须是空目录：

```powershell
$env:RESTORE_DATABASE_URL="postgresql://webofxu:webofxu_dev@localhost:5432/webofxu_restore_drill"
$env:RESTORE_MEDIA_ROOT="./data/restore-drill-media"
pnpm backup:restore backups/<UTC 时间> --confirm
```

恢复完成后应连接隔离数据库核对核心表数量。确认演练结果后，再手动删除隔离数据库和演练媒体目录。

## 健康检查

`GET /api/health` 检查应用与数据库连接。正常返回 HTTP 200 和 `status: ok`；数据库不可用时返回 HTTP 503。局域网进程监控可每分钟调用一次该地址。

## 发布前检查

本地/局域网检查：

```powershell
pnpm release:check
```

公网生产检查会额外强制 HTTPS、非默认数据库密码和固定的 Server Action 加密密钥：

```powershell
$env:RELEASE_BASE_URL="https://your-domain.example"
pnpm release:check --production
```

公网部署应在 Next.js 前使用 Caddy、nginx 或云平台反向代理终止 TLS，不要直接暴露 Node.js 进程。`BETTER_AUTH_URL` 与可信来源必须使用最终 HTTPS 域名；多实例使用同一 `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` 和 `DEPLOYMENT_VERSION`。

Passkey 还需要设置站点域：

```dotenv
SITE_URL=https://your-domain.example
PASSKEY_RP_ID=your-domain.example
PASSKEY_ORIGINS=https://your-domain.example
```

Passkey 与注册它的 RP ID 绑定。本机 `http://localhost` 可用于开发验证，但局域网 IP 的普通 HTTP 不是浏览器安全上下文，不能使用 Passkey。
