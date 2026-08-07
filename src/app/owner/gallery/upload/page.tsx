import type { Metadata } from "next";
import { OwnerSection } from "@/components/owner-section";
import { PhotoUploader } from "@/components/photo-uploader";
import { getAlbums } from "@/modules/content/media-actions";

export const metadata: Metadata = { title: "上传照片" };
export const dynamic = "force-dynamic";

export default async function UploadPhotoPage() {
  const albums = await getAlbums();
  return <OwnerSection active="gallery" eyebrow="PRIVATE ARCHIVE / UPLOAD" title="上传照片" description="照片保存在本机媒体目录，原图与缩略图分开保存，默认仅自己可见。">
    <PhotoUploader albums={albums.map((album) => ({ id: album.id, title: album.title }))} />
  </OwnerSection>;
}
