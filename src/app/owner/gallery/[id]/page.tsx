import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerSection } from "@/components/owner-section";
import { getPhoto } from "@/modules/content/media-actions";

export const metadata: Metadata = { title: "查看照片" };
export const dynamic = "force-dynamic";

export default async function PhotoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const photo = await getPhoto(id);
  if (!photo) notFound();
  const fallback = photo.albumId ? `/owner/gallery/albums/${photo.albumId}` : "/owner/gallery";

  return (
    <OwnerSection active="gallery" eyebrow="PRIVATE ARCHIVE / VIEW" title={photo.title || "未命名照片"} description="纯浏览模式 · 原图受登录权限保护">
      <div className="section-toolbar">
        <Link className="back-action" href={fallback}>← {photo.albumId ? "返回所在相册" : "返回相册首页"}</Link>
        <Link className="button secondary" href={`/owner/gallery/${id}/edit`}>编辑信息</Link>
      </div>
      <figure className="owner-photo-view">
        <Image src={`/api/media/${photo.originalAssetId}`} alt={photo.title || "个人照片"} width={2200} height={1600} unoptimized priority />
        <figcaption>
          <time>{(photo.takenAt ?? photo.createdAt).toLocaleString("zh-CN")}</time>
          {photo.description ? <p>{photo.description}</p> : null}
          <small>{photo.visibility === "public" ? "公开照片" : "私密照片"}</small>
        </figcaption>
      </figure>
    </OwnerSection>
  );
}
