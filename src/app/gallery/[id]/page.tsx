import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/public-shell";
import { PhotoLightbox } from "@/components/photo-lightbox";
import { getPublicAlbum } from "@/modules/content/media-queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const album = await getPublicAlbum((await params).id);
  return { title: album?.title ?? "相册" };
}

export default async function PublicAlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const album = await getPublicAlbum((await params).id);
  if (!album) notFound();
  const photos = album.photos.flatMap((photo) => photo.thumbnailAssetId ? [{ id: photo.id, src: `/api/media/${photo.thumbnailAssetId}`, title: photo.title || "未命名照片", description: photo.description, date: (photo.takenAt ?? photo.createdAt).toLocaleDateString("zh-CN") }] : []);
  return <PublicShell><header className="public-album-head"><Link href="/gallery">← 返回公开相册</Link><span className="kicker">VISUAL ARCHIVE / {photos.length.toString().padStart(2, "0")}</span><h1>{album.title}</h1><p>{album.description || "一组公开的影像记录。"}</p></header>{photos.length ? <PhotoLightbox photos={photos} /> : <p className="empty-state public-empty">这个相册暂时没有公开照片。</p>}</PublicShell>;
}
