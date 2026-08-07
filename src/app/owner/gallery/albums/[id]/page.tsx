import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { OwnerSection } from "@/components/owner-section";
import { deleteAlbum, getAlbum, getAlbumPhotos, updateAlbum } from "@/modules/content/media-actions";

export const metadata: Metadata = { title: "编辑相册" };
export const dynamic = "force-dynamic";

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [album, photos] = await Promise.all([getAlbum(id), getAlbumPhotos(id)]);
  if (!album) notFound();
  return <OwnerSection active="gallery" eyebrow="PRIVATE ARCHIVE / ALBUM" title={album.title} description={`${photos.length} 张照片`}><form className="record-form compact-form" action={updateAlbum.bind(null, id)}><label>相册名称<input name="title" defaultValue={album.title} required maxLength={160} /></label><label>描述<textarea name="description" defaultValue={album.description ?? ""} rows={4} maxLength={2000} /></label><label>可见性<select name="visibility" defaultValue={album.visibility === "public" ? "public" : "private"}><option value="private">仅自己</option><option value="public">公开</option></select></label><label>相册封面<select name="coverPhotoId" defaultValue={photos.find((photo) => photo.thumbnailAssetId === album.coverAssetId)?.id ?? ""}><option value="">自动选择第一张照片</option>{photos.map((photo) => <option key={photo.id} value={photo.id}>{photo.title || "未命名照片"}{photo.visibility === "public" ? " · 公开" : " · 私密"}</option>)}</select></label><small className="form-help">公开相册只会展示其中明确设为公开的照片；私人封面不会出现在公开页面。</small><div className="record-actions"><button className="button primary" type="submit">保存相册</button><Link href="/owner/gallery/upload">上传照片到相册</Link></div></form>{photos.length ? <div className="photo-grid">{photos.map((photo) => <Link className="photo-card" href={`/owner/gallery/${photo.id}`} key={photo.id}>{photo.thumbnailAssetId ? <Image src={`/api/media/${photo.thumbnailAssetId}`} alt={photo.title ?? "相册照片"} width={480} height={360} unoptimized /> : null}<b>{photo.title || "未命名照片"}</b><small>{photo.thumbnailAssetId === album.coverAssetId ? "封面 · " : ""}{photo.visibility === "public" ? "公开" : "私密"}</small></Link>)}</div> : <p className="empty-state">相册里还没有照片，可以上传新照片或在照片编辑页移动进来。</p>}<form className="delete-panel"><div><b>删除相册</b><p>照片会回到“未分类照片”，不会删除原图。</p></div><ConfirmActionButton action={deleteAlbum.bind(null, id)} message="确定删除这个相册吗？其中照片会变为未分类。">删除相册</ConfirmActionButton></form></OwnerSection>;
}
