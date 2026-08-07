import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/public-shell";
import { getPublicAlbum } from "@/modules/content/media-queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const album = await getPublicAlbum((await params).id);
  return { title: album?.title ?? "相册" };
}

export default async function PublicAlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const album = await getPublicAlbum((await params).id);
  if (!album) notFound();
  return <PublicShell><header className="public-album-head"><Link href="/gallery">← 返回公开相册</Link><span className="kicker">VISUAL ARCHIVE / {album.photos.length.toString().padStart(2, "0")}</span><h1>{album.title}</h1><p>{album.description || "一组公开的影像记录。"}</p></header>{album.photos.length ? <div className="public-photo-grid">{album.photos.map((photo) => photo.thumbnailAssetId ? <figure key={photo.id}><Image src={`/api/media/${photo.thumbnailAssetId}`} alt={photo.title ?? "公开照片"} width={1200} height={900} unoptimized /><figcaption><b>{photo.title || "未命名照片"}</b>{photo.description ? <span>{photo.description}</span> : null}<small>{(photo.takenAt ?? photo.createdAt).toLocaleDateString("zh-CN")}</small></figcaption></figure> : null)}</div> : <p className="empty-state public-empty">这个相册暂时没有公开照片。</p>}</PublicShell>;
}
