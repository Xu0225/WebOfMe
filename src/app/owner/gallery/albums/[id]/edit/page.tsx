import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { OwnerSection } from "@/components/owner-section";
import { bulkUpdatePhotos, deleteAlbum, getAlbum, getAlbumPhotos, getAlbums, savePhotoOrder, updateAlbum } from "@/modules/content/media-actions";

export const metadata: Metadata = { title: "管理相册" };
export const dynamic = "force-dynamic";

export default async function EditAlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [album, photos, albums] = await Promise.all([getAlbum(id), getAlbumPhotos(id), getAlbums()]);
  if (!album) notFound();
  const saveOrder = savePhotoOrder.bind(null, id);

  return (
    <OwnerSection active="gallery" eyebrow="PRIVATE ARCHIVE / MANAGE" title={`管理：${album.title}`} description={`${photos.length} 张照片 · 修改信息、封面与照片顺序`}>
      <div className="section-toolbar">
        <Link className="back-action" href={`/owner/gallery/albums/${id}`}>← 返回相册浏览</Link>
        <Link className="button secondary" href={`/owner/gallery/upload?albumId=${id}`}>上传照片到相册</Link>
      </div>
      <form className="record-form compact-form" action={updateAlbum.bind(null, id)}>
        <label>相册名称<input name="title" defaultValue={album.title} required maxLength={160} /></label>
        <label>描述<textarea name="description" defaultValue={album.description ?? ""} rows={4} maxLength={2000} /></label>
        <label>可见性<select name="visibility" defaultValue={album.visibility === "public" ? "public" : "private"}><option value="private">仅自己</option><option value="public">公开</option></select></label>
        <label>相册封面<select name="coverPhotoId" defaultValue={photos.find((photo) => photo.thumbnailAssetId === album.coverAssetId)?.id ?? ""}><option value="">不设置固定封面</option>{photos.map((photo) => <option key={photo.id} value={photo.id}>{photo.title || "未命名照片"}{photo.visibility === "public" ? " · 公开" : " · 私密"}</option>)}</select></label>
        <small className="form-help">公开相册只展示其中明确设为公开的照片；私人封面不会出现在公开页面。</small>
        <div className="record-actions"><button className="button primary" type="submit">保存相册</button></div>
      </form>
      {photos.length ? (
        <form className="album-batch-form" action={bulkUpdatePhotos}>
          <div className="batch-toolbar">
            <div><b>批量编辑与排序</b><small>勾选照片后批量修改；数字越小越靠前。</small></div>
            <select name="operation" defaultValue="private"><option value="private">设为私密</option><option value="public">设为公开</option><option value="move">移动到相册</option></select>
            <select name="targetAlbumId" defaultValue={id}><option value="">未分类照片</option>{albums.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select>
            <button className="button secondary" type="submit">应用到所选</button>
            <button className="button secondary" type="submit" formAction={saveOrder}>保存排序</button>
          </div>
          <div className="photo-grid">
            {photos.map((photo, index) => (
              <article className="photo-card batch-photo-card" key={photo.id}>
                <label className="photo-select"><input type="checkbox" name="photoIds" value={photo.id} /><span>选择</span></label>
                {photo.thumbnailAssetId ? <Image src={`/api/media/${photo.thumbnailAssetId}`} alt={photo.title ?? "相册照片"} width={480} height={360} unoptimized /> : null}
                <Link href={`/owner/gallery/${photo.id}/edit`}><b>{photo.title || "未命名照片"}</b></Link>
                <small>{photo.thumbnailAssetId === album.coverAssetId ? "封面 · " : ""}{photo.visibility === "public" ? "公开" : "私密"}</small>
                <input type="hidden" name="photoOrder" value={photo.id} />
                <label className="sort-order">顺序<input type="number" name={`sortOrder:${photo.id}`} min="0" max="9999" defaultValue={photo.sortOrder || index} /></label>
              </article>
            ))}
          </div>
        </form>
      ) : <p className="empty-state">相册里还没有照片，可以上传新照片或在照片编辑页移动进来。</p>}
      <form className="delete-panel">
        <div><b>删除相册</b><p>照片会回到“未分类照片”，不会删除原图。</p></div>
        <ConfirmActionButton action={deleteAlbum.bind(null, id)} message="确定删除这个相册吗？其中照片会变为未分类。">删除相册</ConfirmActionButton>
      </form>
    </OwnerSection>
  );
}
