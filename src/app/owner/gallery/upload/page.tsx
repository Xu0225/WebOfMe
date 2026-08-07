import type { Metadata } from "next";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { getAlbums, uploadPhotos } from "@/modules/content/media-actions";

export const metadata: Metadata = { title: "上传照片" };
export const dynamic = "force-dynamic";

export default async function UploadPhotoPage() {
  const albums = await getAlbums();
  return <OwnerSection active="gallery" eyebrow="PRIVATE ARCHIVE / UPLOAD" title="上传照片" description="照片保存在本机媒体目录，原图与缩略图分开保存，默认仅自己可见。">
    <form className="record-form" action={uploadPhotos} encType="multipart/form-data">
      <label htmlFor="files">选择照片</label>
      <input id="files" name="files" type="file" accept="image/jpeg,image/png,image/webp" multiple required />
      <small className="form-help">支持 JPEG、PNG、WebP；单张最大 15 MB，一次最多 12 张且总计不超过 60 MB。</small>
      <label htmlFor="albumId">保存到相册</label><select id="albumId" name="albumId" defaultValue=""><option value="">未分类照片</option>{albums.map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}</select>
      <div className="record-actions"><button className="button primary" type="submit">上传并保存</button><Link href="/owner/gallery">取消</Link></div>
    </form>
  </OwnerSection>;
}
