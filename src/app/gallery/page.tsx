import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageIntro, PublicShell } from "@/components/public-shell";
import { getPublicGallery } from "@/modules/content/media-queries";

export const metadata: Metadata = { title: "相册" };
export const dynamic = "force-dynamic";

export default async function PublicGalleryPage() {
  const albums = await getPublicGallery();
  return <PublicShell><PageIntro eyebrow="VISUAL ARCHIVE / PUBLIC" title="相册与片段">只展示经过明确公开的相册与照片，私人影像始终留在个人空间。</PageIntro>{albums.length ? <div className="public-album-grid">{albums.map((album) => <Link href={`/gallery/${album.id}`} className="public-album-card" key={album.id}><div>{album.cover?.thumbnailAssetId ? <Image src={`/api/media/${album.cover.thumbnailAssetId}`} alt={album.cover.title ?? album.title} width={900} height={650} unoptimized /> : <span>暂无公开封面</span>}</div><small>{album.photos.length} PHOTOS</small><h2>{album.title}</h2><p>{album.description || "一组公开的影像记录。"}</p></Link>)}</div> : <p className="empty-state public-empty">还没有公开相册。</p>}</PublicShell>;
}
