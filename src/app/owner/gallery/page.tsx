import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { getAlbums, getPhotos } from "@/modules/content/media-actions";

export const metadata: Metadata = { title: "相册" };
export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const [photos, albums] = await Promise.all([getPhotos(), getAlbums()]);
  return (
    <OwnerSection active="gallery" eyebrow="PRIVATE ARCHIVE" title="相册" description={`${photos.length} 张未分类照片 · 本地存储`}>
      <div className="section-toolbar">
        <span>原图与缩略图均受权限保护</span>
        <div className="toolbar-actions">
          <Link className="button secondary" href="/owner/gallery/albums/new">＋ 新建相册</Link>
          <Link className="button primary" href="/owner/gallery/upload">↑ 批量上传</Link>
        </div>
      </div>
      {albums.length ? (
        <>
          <h2 className="subsection-title">相册</h2>
          <div className="album-grid">
            {albums.map((album) => (
              <Link className="album-card" href={`/owner/gallery/albums/${album.id}`} key={album.id}>
                {album.coverAssetId ? <Image src={`/api/media/${album.coverAssetId}`} alt="" width={160} height={120} unoptimized /> : <span>▦</span>}
                <div>
                  <b>{album.title}</b>
                  <p>{album.description || "暂无描述"}</p>
                  <small>{album.visibility === "public" ? "公开" : "私密"}</small>
                </div>
              </Link>
            ))}
          </div>
        </>
      ) : null}
      <h2 className="subsection-title">未分类照片</h2>
      {photos.length ? (
        <div className="photo-grid">
          {photos.map((photo) => (
            <Link className="photo-card" href={`/owner/gallery/${photo.id}`} key={photo.id}>
              {photo.thumbnailAssetId ? <Image src={`/api/media/${photo.thumbnailAssetId}`} alt={photo.title ?? "个人照片"} width={480} height={360} unoptimized /> : null}
              <b>{photo.title || "未命名照片"}</b>
              <small>● {photo.visibility === "private" ? "私密" : "公开"} · 点击查看</small>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-media">
          <span>◇</span><h2>还没有未分类照片</h2><p>可以上传新照片，或进入相册浏览已有影像。</p>
          <Link className="button primary" href="/owner/gallery/upload">上传照片</Link>
        </div>
      )}
    </OwnerSection>
  );
}
