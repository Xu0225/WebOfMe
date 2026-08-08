import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import pg from "pg";

const baseUrl = process.env.TEST_BASE_URL ?? "http://localhost:3000";
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required.");
const pool = new pg.Pool({ connectionString: databaseUrl });
const suffix = randomUUID().slice(0, 8);
const mediaRoot = path.resolve(process.env.MEDIA_ROOT ?? path.join(process.cwd(), "data", "media"));
const assetIds = [randomUUID(), randomUUID()];
const photoIds = [randomUUID(), randomUUID()];
const projectIds = [randomUUID(), randomUUID()];
const slugs = [`permission-private-${suffix}`, `permission-public-${suffix}`];
const storageKeys = [`tests/${assetIds[0]}.txt`, `tests/${assetIds[1]}.txt`];

test.before(async () => {
  await mkdir(path.join(mediaRoot, "tests"), { recursive: true });
  await Promise.all(storageKeys.map((key, index) => writeFile(path.join(mediaRoot, key), `permission-${index}`)));
  await pool.query("INSERT INTO media_assets (id, storage_key, mime_type, byte_size) VALUES ($1,$2,'text/plain',12),($3,$4,'text/plain',12)", [assetIds[0], storageKeys[0], assetIds[1], storageKeys[1]]);
  await pool.query("INSERT INTO photos (id, original_asset_id, visibility) VALUES ($1,$2,'private'),($3,$4,'public')", [photoIds[0], assetIds[0], photoIds[1], assetIds[1]]);
  await pool.query("INSERT INTO projects (id, slug, title, short_description, body, tags, status, visibility) VALUES ($1,$2,'Private test','hidden','', '[\"permission-filter\"]'::jsonb,'draft','private'),($3,$4,'Public test','visible','safe **Markdown**','[\"permission-filter\"]'::jsonb,'published','public')", [projectIds[0], slugs[0], projectIds[1], slugs[1]]);
});

test.after(async () => {
  await pool.query("DELETE FROM page_views WHERE path = $1", [`/projects/${slugs[1]}`]);
  await pool.query("DELETE FROM projects WHERE id = ANY($1::uuid[])", [projectIds]);
  await pool.query("DELETE FROM photos WHERE id = ANY($1::uuid[])", [photoIds]);
  await pool.query("DELETE FROM media_assets WHERE id = ANY($1::uuid[])", [assetIds]);
  await Promise.all(storageKeys.map((key) => unlink(path.join(mediaRoot, key)).catch(() => undefined)));
  await pool.end();
});

test("health endpoint reports ready", async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal((await response.json()).status, "ok");
});

test("anonymous owner routes redirect to login", async () => {
  for (const route of ["/owner", "/owner/security", "/owner/data", "/owner/analytics", `/owner/projects/${projectIds[0]}/preview`]) {
    const response = await fetch(`${baseUrl}${route}`, { redirect: "manual" });
    assert.ok([302, 303, 307, 308].includes(response.status));
    assert.match(response.headers.get("location") ?? "", /\/login/);
  }
});

test("anonymous data exports are rejected", async () => {
  for (const format of ["json", "diary-markdown", "photo-manifest", "archive"]) assert.equal((await fetch(`${baseUrl}/api/owner/export?format=${format}`)).status, 401);
});

test("two-factor challenge page is available without exposing owner content", async () => {
  const response = await fetch(`${baseUrl}/login/two-factor`);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /双因素验证/);
  assert.doesNotMatch(html, /私人项目笔记/);
});

test("public metadata and passkey challenge endpoints are available", async () => {
  const [robots, sitemap, passkey] = await Promise.all([fetch(`${baseUrl}/robots.txt`), fetch(`${baseUrl}/sitemap.xml`), fetch(`${baseUrl}/api/auth/passkey/generate-authenticate-options`)]);
  assert.equal(robots.status, 200);
  assert.match(await robots.text(), /Disallow: \/owner\//);
  assert.equal(sitemap.status, 200);
  assert.match(await sitemap.text(), new RegExp(`/projects/${slugs[1]}`));
  assert.equal(passkey.status, 200);
  assert.ok((await passkey.json()).challenge);
});

test("public navigation exposes keyboard skip and current-page semantics", async () => {
  const response = await fetch(`${baseUrl}/projects`);
  const html = await response.text();
  assert.match(html, /href="#main-content">跳到主要内容/);
  assert.match(html, /aria-current="page" href="\/projects"/);
  assert.match(html, /id="main-content"/);
});

test("private media is denied and public media is readable", async () => {
  assert.equal((await fetch(`${baseUrl}/api/media/${assetIds[0]}`)).status, 401);
  const publicResponse = await fetch(`${baseUrl}/api/media/${assetIds[1]}`);
  assert.equal(publicResponse.status, 200);
  assert.equal(await publicResponse.text(), "permission-1");
});

test("only published public projects are exposed", async () => {
  assert.equal((await fetch(`${baseUrl}/projects/${slugs[0]}`)).status, 404);
  const publicResponse = await fetch(`${baseUrl}/projects/${slugs[1]}`);
  assert.equal(publicResponse.status, 200);
  const html = await publicResponse.text();
  assert.match(html, /Public test/);
  assert.match(html, /<strong>Markdown<\/strong>/);
});

test("public search finds public projects without leaking private matches", async () => {
  for (const query of ["test", "permission-filter"]) {
    const response = await fetch(`${baseUrl}/search?q=${query}`);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /Public test/);
    assert.doesNotMatch(html, /Private test/);
  }
});

test("project tag filters only include matching public projects", async () => {
  const response = await fetch(`${baseUrl}/projects?tag=permission-filter`);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Public test/);
  assert.doesNotMatch(html, /Private test/);
});

test("privacy analytics accepts public pages and rejects private or cross-origin input", async () => {
  const path = `/projects/${slugs[1]}`;
  assert.equal((await fetch(`${baseUrl}/api/analytics/view`, { method: "POST", headers: { "content-type": "application/json", origin: baseUrl }, body: JSON.stringify({ path }) })).status, 204);
  assert.equal((await fetch(`${baseUrl}/api/analytics/view`, { method: "POST", headers: { "content-type": "application/json", origin: baseUrl }, body: JSON.stringify({ path: "/owner" }) })).status, 400);
  assert.equal((await fetch(`${baseUrl}/api/analytics/view`, { method: "POST", headers: { "content-type": "application/json", origin: "https://attacker.example" }, body: JSON.stringify({ path: "/" }) })).status, 403);
  await pool.query("DELETE FROM page_views WHERE path = $1", [path]);
});
