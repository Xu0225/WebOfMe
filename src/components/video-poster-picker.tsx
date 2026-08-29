"use client";

import Image from "next/image";
import { useRef, useState } from "react";

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "00:00.00";
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds - minutes * 60;
  return `${String(minutes).padStart(2, "0")}:${remainder.toFixed(2).padStart(5, "0")}`;
}

export function VideoPosterPicker({ videoId, initialVersion }: { videoId: string; initialVersion: number }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [posterVersion, setPosterVersion] = useState(initialVersion);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("拖动时间轴，停在喜欢的画面后设为封面。");

  function seek(next: number) {
    const target = Math.max(0, Math.min(duration || 0, next));
    if (videoRef.current) videoRef.current.currentTime = target;
    setSeconds(target);
  }

  async function savePoster() {
    const video = videoRef.current;
    if (!video || !duration) return;
    video.pause();
    const selectedSeconds = video.currentTime;
    setState("saving");
    setMessage(`正在截取 ${formatTime(selectedSeconds)} 的画面…`);
    try {
      const response = await fetch(`/api/videos/${videoId}/poster`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seconds: selectedSeconds }),
      });
      const result = await response.json() as { error?: string; version?: number };
      if (!response.ok) throw new Error(result.error || "封面生成失败。");
      setPosterVersion(result.version ?? Date.now());
      setState("saved");
      setMessage(`已将 ${formatTime(selectedSeconds)} 的画面设为封面。`);
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "封面生成失败，请重试。");
    }
  }

  const posterSrc = `/api/videos/${videoId}/poster?v=${posterVersion}`;
  return (
    <section className="video-poster-picker" aria-labelledby="video-poster-title">
      <header><div><span className="kicker">VIDEO COVER</span><h2 id="video-poster-title">从视频中选择封面</h2></div><span>{formatTime(seconds)} / {formatTime(duration)}</span></header>
      <div className="video-poster-workspace">
        <div className="video-poster-source">
          <video
            ref={videoRef}
            controls
            playsInline
            preload="metadata"
            poster={posterSrc}
            src={`/api/videos/${videoId}`}
            onLoadedMetadata={(event) => { setDuration(event.currentTarget.duration); setSeconds(event.currentTarget.currentTime); }}
            onTimeUpdate={(event) => setSeconds(event.currentTarget.currentTime)}
            onSeeked={(event) => setSeconds(event.currentTarget.currentTime)}
          >你的浏览器不支持视频播放。</video>
          <input aria-label="选择封面时间点" type="range" min="0" max={duration || 0} step="0.01" value={Math.min(seconds, duration || 0)} onChange={(event) => seek(Number(event.target.value))} disabled={!duration || state === "saving"} />
          <div className="video-frame-controls">
            <button type="button" onClick={() => seek(seconds - 1)} disabled={!duration || state === "saving"}>− 1 秒</button>
            <button type="button" onClick={() => seek(seconds - 0.1)} disabled={!duration || state === "saving"}>− 0.1 秒</button>
            <strong>{formatTime(seconds)}</strong>
            <button type="button" onClick={() => seek(seconds + 0.1)} disabled={!duration || state === "saving"}>+ 0.1 秒</button>
            <button type="button" onClick={() => seek(seconds + 1)} disabled={!duration || state === "saving"}>+ 1 秒</button>
          </div>
        </div>
        <div className="video-poster-result">
          <span>当前封面</span>
          <div><Image key={posterVersion} src={posterSrc} alt="当前视频封面" fill sizes="(max-width: 700px) 100vw, 360px" unoptimized /></div>
          <button className="button primary" type="button" onClick={() => void savePoster()} disabled={!duration || state === "saving"}>{state === "saving" ? "正在生成封面…" : "将当前画面设为封面"}</button>
          <p className={state} aria-live="polite">{message}</p>
        </div>
      </div>
    </section>
  );
}
