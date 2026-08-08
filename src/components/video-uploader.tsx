"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

const allowed = new Set(["video/mp4", "video/webm", "video/quicktime"]);
type Item = {
  id: string;
  file: File;
  progress: number;
  state: "queued" | "uploading" | "success" | "error";
  error?: string;
};

function id() {
  return globalThis.crypto?.randomUUID?.() ?? `video-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function VideoUploader({ collections }: { collections: Array<{ id: string; title: string }> }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [collectionId, setCollectionId] = useState("");
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState("");
  const completed = items.filter((item) => item.state === "success").length;
  const overall = useMemo(
    () => items.length ? Math.round(items.reduce((sum, item) => sum + item.progress, 0) / items.length) : 0,
    [items],
  );

  function select(files: FileList | null) {
    const selected = files ? [...files] : [];
    const existing = new Set(items.map((item) => `${item.file.name}:${item.file.size}:${item.file.lastModified}`));
    const additions = selected.filter((file) => !existing.has(`${file.name}:${file.size}:${file.lastModified}`));
    const invalid = additions.find((file) => !allowed.has(file.type) || file.size === 0);
    if (invalid) {
      setMessage(`${invalid.name} 格式不受支持或文件内容为空。`);
      return;
    }
    setMessage(additions.length ? "" : selected.length ? "这些视频已经在队列中。" : "");
    setItems((current) => [
      ...current,
      ...additions.map((file) => ({ id: id(), file, progress: 0, state: "queued" as const })),
    ]);
  }

  function upload(item: Item) {
    return new Promise<boolean>((resolve) => {
      const xhr = new XMLHttpRequest();
      const data = new FormData();
      data.append("file", item.file);
      data.append("collectionId", collectionId);
      setItems((current) => current.map((candidate) => candidate.id === item.id
        ? { ...candidate, state: "uploading", progress: 0, error: undefined }
        : candidate));
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          setItems((current) => current.map((candidate) => candidate.id === item.id
            ? { ...candidate, progress: Math.min(95, Math.round(event.loaded / event.total * 95)) }
            : candidate));
        }
      };
      const finish = (success: boolean, error?: string) => {
        setItems((current) => current.map((candidate) => candidate.id === item.id
          ? { ...candidate, state: success ? "success" : "error", progress: success ? 100 : candidate.progress, error }
          : candidate));
        resolve(success);
      };
      xhr.onload = () => {
        let body: { error?: string } = {};
        try { body = JSON.parse(xhr.responseText); } catch {}
        finish(xhr.status >= 200 && xhr.status < 300, body.error ?? "上传失败，请重试。");
      };
      xhr.onerror = () => finish(false, "网络连接中断，请重试。");
      xhr.open("POST", "/api/videos/upload");
      xhr.send(data);
    });
  }

  async function uploadPending() {
    setRunning(true);
    for (const item of items.filter((candidate) => candidate.state === "queued" || candidate.state === "error")) {
      await upload(item);
    }
    setRunning(false);
    setMessage("上传队列已完成。");
  }

  return (
    <div className="record-form video-upload">
      <label htmlFor="video-collection">归入视频集</label>
      <select id="video-collection" value={collectionId} onChange={(event) => setCollectionId(event.target.value)} disabled={running}>
        <option value="">未归集视频</option>
        {collections.map((collection) => <option key={collection.id} value={collection.id}>{collection.title}</option>)}
      </select>
      <label htmlFor="video-file">选择视频</label>
      <input
        id="video-file"
        type="file"
        multiple
        accept="video/mp4,video/webm,video/quicktime"
        onChange={(event) => {
          select(event.target.files);
          event.currentTarget.value = "";
        }}
        disabled={running}
      />
      <small className="form-help">可多次追加选择，应用内不限制文件数量和大小。支持 MP4、WebM、MOV；视频会逐个上传，避免手机 Wi-Fi 同时传输多个大文件。</small>
      {message ? <p className="form-help">{message}</p> : null}
      {items.length ? (
        <>
          <div className="upload-summary">
            <div><span>{completed} / {items.length} 已完成 · 逐个上传</span><b>{overall}%</b></div>
            <progress max="100" value={overall}>{overall}%</progress>
            <button type="button" onClick={() => { setItems([]); setMessage(""); }} disabled={running}>清空队列显示</button>
          </div>
          <div className="upload-list">
            {items.map((item) => (
              <article key={item.id}>
                <div>
                  <b>{item.file.name}</b>
                  <small>{(item.file.size / 1024 / 1024).toFixed(1)} MB · {item.state === "queued" ? "等待上传" : item.state === "uploading" ? "上传中" : item.state === "success" ? "已完成" : item.error}</small>
                </div>
                <progress max="100" value={item.progress}>{item.progress}%</progress>
                <span className={item.state}>{item.state === "success" ? "✓" : `${item.progress}%`}</span>
              </article>
            ))}
          </div>
        </>
      ) : null}
      <div className="record-actions">
        <button className="button primary" type="button" onClick={() => void uploadPending()} disabled={running || !items.some((item) => item.state === "queued" || item.state === "error")}>
          {running ? `正在上传 ${overall}%` : completed ? "上传剩余视频" : "开始批量上传"}
        </button>
        {completed ? <button className="button secondary" type="button" onClick={() => router.push(collectionId ? `/owner/videos/collections/${collectionId}` : "/owner/videos")}>查看已上传视频</button> : null}
        <Link href="/owner/videos">← 返回视频库</Link>
      </div>
    </div>
  );
}
