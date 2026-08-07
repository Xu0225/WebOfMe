import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { getPhotos } from "@/modules/content/media-actions";

export const metadata: Metadata = { title: "相册" };
export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const photos = await getPhotos();
  return <OwnerSection active="gallery" eyebrow="PRIVATE ARCHIVE" title="相册" description={`${photos.length} 张照片 · 本地存储`}>
    <div className="section-toolbar"><span>原图与缩略图均受权限保护</span><Link className="button primary" href="/owner/gallery/upload">↑ 批量上传</Link></div>
    {photos.length ? <div className="photo-grid">{photos.map((photo) => <Link className="photo-card" href={`/owner/gallery/${photo.id}`} key={photo.id}>{photo.thumbnailAssetId ? <Image src={`/api/media/${photo.thumbnailAssetId}`} alt={photo.title ?? "个人照片"} width={480} height={360} unoptimized /> : null}<b>{photo.title || "未命名照片"}</b><small>● {photo.visibility === "private" ? "私密" : "公开"} · 点击编辑</small></Link>)}</div> : <div className="empty-media"><span>▦</span><h2>还没有照片</h2><p>上传第一张照片，开始建立自己的视觉档案。</p><Link className="button primary" href="/owner/gallery/upload">上传照片</Link></div>}
  </OwnerSection>;
}
