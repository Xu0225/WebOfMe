import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { OwnerSection } from "@/components/owner-section";
import { deletePhoto, getAlbums, getPhoto, updatePhoto } from "@/modules/content/media-actions";

export const metadata: Metadata = { title: "编辑照片" };
export const dynamic = "force-dynamic";

function dateTimeValue(value: Date | null) {
  if (!value) return "";
  const offset = value.getTimezoneOffset() * 60_000;
  return new Date(value.getTime() - offset).toISOString().slice(0, 16);
}

export default async function EditPhotoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [photo, albums] = await Promise.all([getPhoto(id), getAlbums()]);
  if (!photo) notFound();
  const fallback = photo.albumId ? `/owner/gallery/albums/${photo.albumId}` : "/owner/gallery";

  return (
    <OwnerSection active="gallery" eyebrow="PRIVATE ARCHIVE / EDIT" title="编辑照片" description="修改说明、归属与可见性，或永久删除照片。">
      <div className="section-toolbar"><Link className="back-action" href={`/owner/gallery/${id}`}>← 返回照片查看</Link></div>
      <div className="photo-editor-layout">
        <div className="photo-preview">{photo.thumbnailAssetId ? <Image src={`/api/media/${photo.thumbnailAssetId}`} alt={photo.title ?? "个人照片"} width={900} height={700} unoptimized /> : null}</div>
        <div>
          <form className="record-form" action={updatePhoto.bind(null, id)}>
            <label htmlFor="title">标题</label><input id="title" name="title" defaultValue={photo.title ?? ""} maxLength={160} />
            <label htmlFor="description">描述</label><textarea id="description" name="description" defaultValue={photo.description ?? ""} rows={6} maxLength={2000} />
            <label htmlFor="takenAt">拍摄时间</label><input id="takenAt" name="takenAt" type="datetime-local" defaultValue={dateTimeValue(photo.takenAt)} />
            <label htmlFor="visibility">可见性</label><select id="visibility" name="visibility" defaultValue={photo.visibility === "public" ? "public" : "private"}><option value="private">仅自己</option><option value="public">公开媒体</option></select>
            <label htmlFor="albumId">所属相册</label><select id="albumId" name="albumId" defaultValue={photo.albumId ?? ""}><option value="">未分类照片</option>{albums.map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}</select>
            <small className="form-help">公开媒体可通过其资源地址被匿名访问；私密媒体始终需要登录会话。</small>
            <div className="record-actions"><button className="button primary" type="submit">保存信息</button><Link href={fallback}>返回所在位置</Link></div>
          </form>
          <form className="delete-panel">
            <div><b>删除照片</b><p>将同时删除数据库记录、原图和缩略图，此操作不可恢复。</p></div>
            <ConfirmActionButton action={deletePhoto.bind(null, id)} message="确定永久删除这张照片及其原图吗？">永久删除</ConfirmActionButton>
          </form>
        </div>
      </div>
    </OwnerSection>
  );
}
