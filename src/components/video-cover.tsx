"use client";

import { useRef, useState } from "react";

export function VideoCover({ src, title }: { src: string; title: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [cover, setCover] = useState<string | null>(null);
  function capture() {
    const element = video.current;
    if (!element || !element.videoWidth || !element.videoHeight) return;
    const canvas = document.createElement("canvas"); canvas.width = element.videoWidth; canvas.height = element.videoHeight;
    canvas.getContext("2d")?.drawImage(element, 0, 0, canvas.width, canvas.height);
    element.pause(); setCover(canvas.toDataURL("image/jpeg", 0.8));
  }
  return <div className="video-cover">{cover ? <img /* eslint-disable-line @next/next/no-img-element -- browser generated */ src={cover} alt={`${title} 的视频封面`} /> : null}<video ref={video} muted playsInline autoPlay preload="auto" src={src} onLoadedData={() => { if (video.current) video.current.currentTime = Math.min(0.12, Math.max(0, video.current.duration / 20)); }} onSeeked={capture} /></div>;
}
