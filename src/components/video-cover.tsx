export function VideoCover({ src, title }: { src: string; title: string }) {
  void src;
  return <div className="video-cover video-cover-placeholder" aria-label={`${title} 的视频封面`}><span>▷</span><small>PRIVATE VIDEO</small></div>;
}
