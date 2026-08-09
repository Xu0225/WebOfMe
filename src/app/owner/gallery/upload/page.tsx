import type { Metadata } from "next";
import { OwnerSection } from "@/components/owner-section";
import { PhotoUploader } from "@/components/photo-uploader";
import { getAlbums } from "@/modules/content/media-actions";

export const metadata: Metadata = { title: "上传照片" };
export const dynamic = "force-dynamic";

export default async function UploadPhotoPage({
  searchParams,
}: {
  searchParams: Promise<{ albumId?: string | string[] }>;
}) {
  const [albums, params] = await Promise.all([getAlbums(), searchParams]);
  const requested = Array.isArray(params.albumId) ? params.albumId[0] : params.albumId;
  const initialAlbumId = requested && albums.some((album) => album.id === requested) ? requested : "";
  return (
    <OwnerSection active="gallery" eyebrow="PRIVATE ARCHIVE / UPLOAD" title="上传照片" description="照片保存在本地媒体目录，原图与缩略图分开保存，默认仅自己可见。">
      <PhotoUploader albums={albums.map((album) => ({ id: album.id, title: album.title }))} initialAlbumId={initialAlbumId} />
    </OwnerSection>
  );
}
