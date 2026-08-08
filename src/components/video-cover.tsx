import Image from "next/image";

export function VideoCover({
  src,
  title,
  hasPoster,
}: {
  src: string;
  title: string;
  hasPoster: boolean;
}) {
  return (
    <div className="video-cover video-cover-placeholder" aria-label={`${title} 的视频封面`}>
      {hasPoster ? (
        <Image
          src={src}
          alt={`${title} 的视频封面`}
          fill
          sizes="(max-width: 600px) 130px, (max-width: 900px) 50vw, 320px"
          unoptimized
        />
      ) : null}
      <span aria-hidden="true">▶</span>
      <small>PRIVATE VIDEO</small>
    </div>
  );
}
