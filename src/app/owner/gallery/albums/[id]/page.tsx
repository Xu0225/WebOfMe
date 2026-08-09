import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerSection } from "@/components/owner-section";
import { PhotoLightbox } from "@/components/photo-lightbox";
import { getAlbum, getAlbumPhotos } from "@/modules/content/media-actions";

export const metadata: Metadata = { title: "浏览相册" };
export const dynamic = "force-dynamic";

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [album, photos] = await Promise.all([getAlbum(id), getAlbumPhotos(id)]);
  if (!album) notFound();

  return (
    <OwnerSection active="gallery" eyebrow="PRIVATE ARCHIVE / ALBUM" title={album.title} description={`${photos.length} 张照片 · ${album.description || "仅自己可见的影像记录"}`}>
      <div className="section-toolbar">
        <Link className="back-action" href="/owner/gallery">← 返回相册首页</Link>
        <div className="toolbar-actions">
          <Link className="button secondary" href={`/owner/gallery/albums/${id}/edit`}>管理相册</Link>
          <Link className="button primary" href={`/owner/gallery/upload?albumId=${id}`}>上传照片</Link>
        </div>
      </div>
      {photos.length ? (
        <PhotoLightbox photos={photos.map((photo) => ({
          id: photo.id,
          src: `/api/media/${photo.originalAssetId}`,
          thumbnailSrc: photo.thumbnailAssetId ? `/api/media/${photo.thumbnailAssetId}` : undefined,
          title: photo.title || "未命名照片",
          description: photo.description,
          date: (photo.takenAt ?? photo.createdAt).toLocaleDateString("zh-CN"),
        }))} />
      ) : (
        <div className="empty-media">
          <span>◇</span><h2>相册还是空的</h2><p>上传照片后，这里会以纯浏览模式展示。</p>
          <Link className="button primary" href={`/owner/gallery/upload?albumId=${id}`}>上传照片</Link>
        </div>
      )}
    </OwnerSection>
  );
}
