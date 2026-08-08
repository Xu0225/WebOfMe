export function VideoCover({ src, title }: { src: string; title: string }) {
  return <video className="video-cover" muted playsInline preload="metadata" aria-label={`${title} 的视频封面`} src={src} />;
}
