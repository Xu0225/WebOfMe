"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

type LightboxPhoto = { id: string; src: string; thumbnailSrc?: string; title: string; description: string | null; date: string };

export function PhotoLightbox({ photos }: { photos: LightboxPhoto[] }) {
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    if (active === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
      if (event.key === "ArrowLeft") setActive((value) => value === null ? null : (value - 1 + photos.length) % photos.length);
      if (event.key === "ArrowRight") setActive((value) => value === null ? null : (value + 1) % photos.length);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener("keydown", onKeyDown); };
  }, [active, photos.length]);

  const current = active === null ? null : photos[active];
  return <>
    <div className="public-photo-grid">{photos.map((photo, index) => <figure key={photo.id}>
      <button className="lightbox-trigger" type="button" onClick={() => setActive(index)} aria-label={`查看大图：${photo.title}`}>
        <Image src={photo.thumbnailSrc ?? photo.src} alt={photo.title} width={1200} height={900} unoptimized />
      </button>
      <figcaption><b>{photo.title}</b>{photo.description ? <span>{photo.description}</span> : null}<small>{photo.date}</small></figcaption>
    </figure>)}</div>
    {current ? <div className="lightbox" role="dialog" aria-modal="true" aria-label={current.title} onMouseDown={(event) => { if (event.currentTarget === event.target) setActive(null); }}>
      <button className="lightbox-close" type="button" onClick={() => setActive(null)} aria-label="关闭大图">×</button>
      {photos.length > 1 ? <button className="lightbox-nav previous" type="button" onClick={() => setActive((active! - 1 + photos.length) % photos.length)} aria-label="上一张">‹</button> : null}
      <div className="lightbox-content"><Image src={current.src} alt={current.title} width={2200} height={1600} unoptimized priority /><div><b>{current.title}</b>{current.description ? <p>{current.description}</p> : null}<small>{current.date} · {(active ?? 0) + 1} / {photos.length}</small></div></div>
      {photos.length > 1 ? <button className="lightbox-nav next" type="button" onClick={() => setActive((active! + 1) % photos.length)} aria-label="下一张">›</button> : null}
    </div> : null}
  </>;
}
