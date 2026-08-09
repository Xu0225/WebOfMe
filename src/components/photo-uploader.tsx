"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type UploadItem = { id: string; file: File; progress: number; state: "queued" | "uploading" | "success" | "error"; error?: string };
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxBytes = 15 * 1024 * 1024;
let uploadIdSequence = 0;

function createUploadId() {
  const browserCrypto = globalThis.crypto;
  if (typeof browserCrypto?.randomUUID === "function") return browserCrypto.randomUUID();
  uploadIdSequence += 1;
  const random = new Uint32Array(2);
  if (typeof browserCrypto?.getRandomValues === "function") browserCrypto.getRandomValues(random);
  else { random[0] = Math.floor(Math.random() * 0xffffffff); random[1] = Math.floor(Math.random() * 0xffffffff); }
  return `upload-${Date.now()}-${random[0].toString(36)}${random[1].toString(36)}-${uploadIdSequence}`;
}

export function PhotoUploader({ albums, initialAlbumId = "" }: { albums: Array<{ id: string; title: string }>; initialAlbumId?: string }) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [albumId, setAlbumId] = useState(initialAlbumId);
  const [batchError, setBatchError] = useState("");
  const [running, setRunning] = useState(false);
  const completed = items.filter((item) => item.state === "success").length;
  const overall = useMemo(() => items.length ? Math.round(items.reduce((total, item) => total + item.progress, 0) / items.length) : 0, [items]);

  function selectFiles(files: FileList | null) {
    const selected = files ? [...files] : [];
    const existingKeys = new Set(items.map((item) => `${item.file.name}:${item.file.size}:${item.file.lastModified}`));
    const additions = selected.filter((file) => !existingKeys.has(`${file.name}:${file.size}:${file.lastModified}`));
    if (items.length + additions.length > 12) { setBatchError("队列一次最多保留 12 张照片，请先上传或清空后再选择。"); return; }
    if ([...items.map((item) => item.file), ...additions].reduce((total, file) => total + file.size, 0) > 60 * 1024 * 1024) { setBatchError("整个上传队列总大小不能超过 60 MB。"); return; }
    const invalid = additions.find((file) => !allowedTypes.has(file.type) || file.size === 0 || file.size > maxBytes);
    if (invalid) { setBatchError(`${invalid.name} 格式不支持、内容为空或超过 15 MB。`); return; }
    setBatchError(additions.length ? "" : selected.length ? "这些照片已经在队列中。" : "");
    setItems((current) => [...current, ...additions.map((file) => ({ id: createUploadId(), file, progress: 0, state: "queued" as const }))]);
  }

  function upload(item: UploadItem) {
    return new Promise<void>((resolve) => {
      const xhr = new XMLHttpRequest();
      const data = new FormData();
      data.append("file", item.file);
      data.append("albumId", albumId);
      setItems((current) => current.map((candidate) => candidate.id === item.id ? { ...candidate, state: "uploading", progress: 0, error: undefined } : candidate));
      xhr.upload.onprogress = (event) => { if (event.lengthComputable) setItems((current) => current.map((candidate) => candidate.id === item.id ? { ...candidate, progress: Math.min(95, Math.round(event.loaded / event.total * 95)) } : candidate)); };
      xhr.onload = () => {
        let payload: { error?: string } = {};
        try { payload = JSON.parse(xhr.responseText) as { error?: string }; } catch {}
        const success = xhr.status >= 200 && xhr.status < 300;
        setItems((current) => current.map((candidate) => candidate.id === item.id ? { ...candidate, state: success ? "success" : "error", progress: success ? 100 : candidate.progress, error: success ? undefined : payload.error ?? "上传失败，请重试。" } : candidate));
        resolve();
      };
      xhr.onerror = () => { setItems((current) => current.map((candidate) => candidate.id === item.id ? { ...candidate, state: "error", error: "网络连接中断，请重试。" } : candidate)); resolve(); };
      xhr.ontimeout = () => { setItems((current) => current.map((candidate) => candidate.id === item.id ? { ...candidate, state: "error", error: "上传等待超时，请检查 Wi-Fi 后重试。" } : candidate)); resolve(); };
      xhr.open("POST", "/api/media/upload");
      xhr.timeout = 120_000;
      xhr.send(data);
    });
  }

  async function uploadPending() {
    setRunning(true);
    const pending = items.filter((candidate) => candidate.state === "queued" || candidate.state === "error");
    let cursor = 0;
    async function worker() { while (cursor < pending.length) { const item = pending[cursor]; cursor += 1; await upload(item); } }
    await Promise.all(Array.from({ length: Math.min(2, pending.length) }, () => worker()));
    setRunning(false);
  }

  return <div className="record-form upload-workspace">
    <label htmlFor="albumId">保存到相册</label><select id="albumId" value={albumId} onChange={(event) => setAlbumId(event.target.value)} disabled={running}><option value="">未分类照片</option>{albums.map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}</select>
    <label htmlFor="files">选择照片</label>
    <input id="files" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => { selectFiles(event.target.files); event.currentTarget.value = ""; }} disabled={running} />
    <small className="form-help">可多次追加选择，重复照片会自动忽略。支持 JPEG、PNG、WebP；单张最大 15 MB，队列最多 12 张且总计不超过 60 MB。</small>
    {batchError ? <p className="form-error" role="alert">{batchError}</p> : null}
    {items.length ? <div className="upload-summary" aria-live="polite"><div><span>{completed} / {items.length} 已完成 · 两张并发上传</span><b>{overall}%</b></div><progress max="100" value={overall}>{overall}%</progress><button type="button" onClick={() => { setItems([]); setBatchError(""); }} disabled={running}>清空显示队列（不会删除已上传照片）</button></div> : null}
    <div className="upload-list">{items.map((item) => <article key={item.id}><div><b>{item.file.name}</b><small>{(item.file.size / 1024 / 1024).toFixed(2)} MB · {item.state === "queued" ? "等待上传" : item.state === "uploading" ? "上传中" : item.state === "success" ? "已完成" : item.error}</small></div><progress max="100" value={item.progress}>{item.progress}%</progress>{item.state === "error" ? <button type="button" onClick={() => void upload(item)} disabled={running}>重试</button> : <span className={item.state}>{item.state === "success" ? "✓" : `${item.progress}%`}</span>}</article>)}</div>
    <div className="record-actions upload-actions"><button className="button primary" type="button" onClick={() => void uploadPending()} disabled={running || !items.some((item) => item.state === "queued" || item.state === "error")}>{running ? "正在上传…" : completed ? "上传剩余照片" : "开始上传"}</button><Link href="/owner/gallery">← 返回相册</Link></div>
  </div>;
}
