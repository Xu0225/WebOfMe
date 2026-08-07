import "dotenv/config";
import { access, readdir } from "node:fs/promises";
import path from "node:path";
import { verifyBackup } from "./verify-backup";

type Check = { level: "pass" | "warn" | "fail"; name: string; detail: string };
const checks: Check[] = [];
const production = process.argv.includes("--production");
const add = (level: Check["level"], name: string, detail: string) => checks.push({ level, name, detail });

function secretCheck() {
  const value = process.env.BETTER_AUTH_SECRET ?? "";
  const weak = value.length < 32 || /replace|example|changeme/i.test(value);
  add(weak ? "fail" : "pass", "认证密钥", weak ? "BETTER_AUTH_SECRET 缺失、过短或仍是示例值。" : "长度与示例值检查通过。");
  add(process.env.ALLOW_INITIAL_SIGNUP === "true" ? "fail" : "pass", "公开注册", process.env.ALLOW_INITIAL_SIGNUP === "true" ? "ALLOW_INITIAL_SIGNUP 仍为 true。" : "公开注册已关闭。");
}

function urlChecks() {
  try {
    const authUrl = new URL(process.env.BETTER_AUTH_URL ?? "");
    add(!production || authUrl.protocol === "https:" ? "pass" : "fail", "站点协议", production && authUrl.protocol !== "https:" ? "生产环境必须使用 HTTPS。" : authUrl.origin);
    const trusted = (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "").split(",").map((item) => item.trim()).filter(Boolean);
    add(trusted.includes(authUrl.origin) || authUrl.origin === (process.env.BETTER_AUTH_URL ?? "") ? "pass" : "warn", "可信来源", "确认反向代理域名均列入 BETTER_AUTH_TRUSTED_ORIGINS。");
  } catch { add("fail", "站点地址", "BETTER_AUTH_URL 不是有效 URL。"); }
}

function databaseCheck() {
  try {
    const url = new URL(process.env.DATABASE_URL ?? "");
    const defaultPassword = decodeURIComponent(url.password) === "webofxu_dev";
    add(production && defaultPassword ? "fail" : "pass", "数据库配置", production && defaultPassword ? "生产环境仍在使用开发数据库密码。" : "数据库 URL 格式有效。");
  } catch { add("fail", "数据库配置", "DATABASE_URL 不是有效 URL。"); }
}

function encryptionCheck() {
  const value = process.env.NEXT_SERVER_ACTIONS_ENCRYPTION_KEY ?? "";
  let valid = false;
  try { valid = [16, 24, 32].includes(Buffer.from(value, "base64").length) && Buffer.from(value, "base64").toString("base64").replace(/=+$/, "") === value.replace(/=+$/, ""); } catch {}
  add(valid ? "pass" : production ? "fail" : "warn", "Server Action 密钥", valid ? "固定加密密钥格式有效。" : "多实例或滚动部署前设置有效 Base64 AES 密钥。");
}

function passkeyCheck() {
  const rpId = process.env.PASSKEY_RP_ID ?? "";
  const origins = (process.env.PASSKEY_ORIGINS ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  const validRpId = Boolean(rpId) && !rpId.includes(":") && !rpId.includes("/");
  const secureOrigins = origins.length > 0 && origins.every((origin) => origin.startsWith("https://") || origin.startsWith("http://localhost"));
  add(validRpId && secureOrigins ? "pass" : production ? "fail" : "warn", "Passkey 域配置", validRpId && secureOrigins ? `${rpId} · ${origins.length} 个允许来源` : "生产部署前设置 PASSKEY_RP_ID 和 HTTPS PASSKEY_ORIGINS。");
}

async function backupCheck() {
  const root = path.join(process.cwd(), "backups");
  try {
    const entries = (await readdir(root, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort().reverse();
    if (!entries[0]) throw new Error("missing");
    const result = await verifyBackup(path.join(root, entries[0]));
    add("pass", "最新备份", `${path.basename(result.root)} · ${result.manifest.files.length} 个文件校验通过。`);
  } catch { add(production ? "fail" : "warn", "最新备份", "未找到可通过完整性校验的备份。"); }
}

async function runtimeChecks() {
  const mediaRoot = path.resolve(process.env.MEDIA_ROOT ?? path.join(process.cwd(), "data", "media"));
  try { await access(mediaRoot); add("pass", "媒体目录", mediaRoot); } catch { add("fail", "媒体目录", "MEDIA_ROOT 不可访问。"); }
  const baseUrl = process.env.RELEASE_BASE_URL;
  if (!baseUrl) { add("warn", "在线健康检查", "设置 RELEASE_BASE_URL 后可检查部署实例。"); return; }
  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/health`, { signal: AbortSignal.timeout(8_000) });
    const body = await response.json() as { status?: string };
    add(response.ok && body.status === "ok" ? "pass" : "fail", "在线健康检查", `HTTP ${response.status} · ${body.status ?? "unknown"}`);
  } catch { add("fail", "在线健康检查", "无法连接 RELEASE_BASE_URL/api/health。"); }
}

async function main() {
  secretCheck(); urlChecks(); databaseCheck(); encryptionCheck(); passkeyCheck(); await backupCheck(); await runtimeChecks();
  for (const item of checks) console.log(`${item.level === "pass" ? "PASS" : item.level === "warn" ? "WARN" : "FAIL"}  ${item.name} — ${item.detail}`);
  const failures = checks.filter((item) => item.level === "fail").length;
  console.log(JSON.stringify({ ok: failures === 0, mode: production ? "production" : "local", passed: checks.filter((item) => item.level === "pass").length, warnings: checks.filter((item) => item.level === "warn").length, failures }));
  if (failures) process.exit(1);
}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
