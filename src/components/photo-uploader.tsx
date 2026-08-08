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

export function PhotoUploader({ albums }: { albums: Array<{ id: string; title: string }> }) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [albumId, setAlbumId] = useState("");
  const [batchError, setBatchError] = useState("");
  const [running, setRunning] = useState(false);
  const completed = items.filter((item) => item.state === "success").length;
  const overall = useMemo(() => items.length ? Math.round(items.reduce((total, item) => total + item.progress, 0) / items.length) : 0, [items]);

  function selectFiles(files: FileList | null) {
    const selected = files ? [...files] : [];
    if (selected.length > 12) { setBatchError("一次最多选择 12 张照片。"); return; }
    if (selected.reduce((total, file) => total + file.size, 0) > 60 * 1024 * 1024) { setBatchError("所选照片总大小不能超过 60 MB。"); return; }
    const invalid = selected.find((file) => !allowedTypes.has(file.type) || file.size === 0 || file.size > maxBytes);
    if (invalid) { setBatchError(`${invalid.name} 格式不支持、内容为空或超过 15 MB。`); return; }
    setBatchError("");
    setItems(selected.map((file) => ({ id: createUploadId(), file, progress: 0, state: "queued" })));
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
    for (const item of items.filter((candidate) => candidate.state === "queued" || candidate.state === "error")) await upload(item);
    setRunning(false);
  }

  return <div className="record-form upload-workspace">
    <label htmlFor="files">选择照片</label>
    <input id="files" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => selectFiles(event.target.files)} disabled={running} />
    <small className="form-help">支持 JPEG、PNG、WebP；单张最大 15 MB，一次最多 12 张且总计不超过 60 MB。</small>
    <label htmlFor="albumId">保存到相册</label><select id="albumId" value={albumId} onChange={(event) => setAlbumId(event.target.value)} disabled={running}><option value="">未分类照片</option>{albums.map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}</select>
    {batchError ? <p className="form-error" role="alert">{batchError}</p> : null}
    {items.length ? <div className="upload-summary"><div><span>{completed} / {items.length} 已完成</span><b>{overall}%</b></div><progress max="100" value={overall}>{overall}%</progress></div> : null}
    <div className="upload-list">{items.map((item) => <article key={item.id}><div><b>{item.file.name}</b><small>{(item.file.size / 1024 / 1024).toFixed(2)} MB · {item.state === "queued" ? "等待上传" : item.state === "uploading" ? "上传中" : item.state === "success" ? "已完成" : item.error}</small></div><progress max="100" value={item.progress}>{item.progress}%</progress>{item.state === "error" ? <button type="button" onClick={() => void upload(item)} disabled={running}>重试</button> : <span className={item.state}>{item.state === "success" ? "✓" : `${item.progress}%`}</span>}</article>)}</div>
    <div className="record-actions"><button className="button primary" type="button" onClick={() => void uploadPending()} disabled={running || !items.some((item) => item.state === "queued" || item.state === "error")}>{running ? "正在上传…" : completed ? "继续上传未完成项" : "开始上传"}</button>{completed ? <Link href="/owner/gallery">完成，返回相册</Link> : <Link href="/owner/gallery">取消</Link>}</div>
  </div>;
}
