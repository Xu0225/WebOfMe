"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const allowed = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const maxBytes = 250 * 1024 * 1024;

export function VideoUploader({ collections }: { collections: Array<{ id: string; title: string }> }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null); const [collectionId, setCollectionId] = useState(""); const [progress, setProgress] = useState(0); const [state, setState] = useState<"idle" | "uploading" | "success" | "error">("idle"); const [message, setMessage] = useState("");
  function select(selected: File | null) { if (!selected) return; if (!allowed.has(selected.type) || selected.size === 0 || selected.size > maxBytes) { setFile(null); setState("error"); setMessage("仅支持 MP4、WebM、MOV，且单个文件不超过 250 MB。"); return; } setFile(selected); setState("idle"); setProgress(0); setMessage(""); }
  function upload() { if (!file) return; const xhr = new XMLHttpRequest(); const data = new FormData(); data.append("file", file); data.append("collectionId", collectionId); setState("uploading"); setProgress(0); xhr.upload.onprogress = (event) => { if (event.lengthComputable) setProgress(Math.round(event.loaded / event.total * 95)); }; xhr.onload = () => { let body: { id?: string; error?: string } = {}; try { body = JSON.parse(xhr.responseText); } catch {} if (xhr.status >= 200 && xhr.status < 300 && body.id) { setState("success"); setProgress(100); setMessage("上传完成，正在打开视频详情…"); router.push(`/owner/videos/${body.id}`); } else { setState("error"); setMessage(body.error ?? "上传失败，请重试。"); } }; xhr.onerror = () => { setState("error"); setMessage("网络连接中断，请重试。"); }; xhr.timeout = 300_000; xhr.ontimeout = () => { setState("error"); setMessage("上传等待超时，请检查网络后重试。"); }; xhr.open("POST", "/api/videos/upload"); xhr.send(data); }
  return <div className="record-form video-upload"><label htmlFor="video-collection">归入视频集</label><select id="video-collection" value={collectionId} onChange={(event) => setCollectionId(event.target.value)} disabled={state === "uploading"}><option value="">未归集视频</option>{collections.map((collection) => <option key={collection.id} value={collection.id}>{collection.title}</option>)}</select><label htmlFor="video-file">选择视频</label><input id="video-file" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(event) => { select(event.target.files?.[0] ?? null); event.currentTarget.value = ""; }} disabled={state === "uploading"} /><small className="form-help">支持 MP4、WebM、MOV；单个文件最大 250 MB。视频默认仅自己可见。</small>{file ? <div className="upload-summary"><div><span>{file.name}</span><b>{(file.size / 1024 / 1024).toFixed(1)} MB</b></div><progress max="100" value={progress}>{progress}%</progress></div> : null}{message ? <p className={state === "error" ? "form-error" : "form-help"}>{message}</p> : null}<div className="record-actions"><button className="button primary" type="button" onClick={upload} disabled={!file || state === "uploading"}>{state === "uploading" ? `上传中 ${progress}%` : "上传视频"}</button><Link href="/owner/videos">← 返回视频库</Link></div></div>;
}
