import type { Metadata } from "next";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { createAlbum } from "@/modules/content/media-actions";

export const metadata: Metadata = { title: "新建相册" };

export default function NewAlbumPage() {
  return <OwnerSection active="gallery" eyebrow="PRIVATE ARCHIVE / ALBUM" title="新建相册" description="用相册整理照片；新相册默认仅自己可见。"><form className="record-form" action={createAlbum}><label>相册名称<input name="title" required maxLength={160} /></label><label>描述<textarea name="description" rows={5} maxLength={2000} /></label><label>可见性<select name="visibility" defaultValue="private"><option value="private">仅自己</option><option value="public">公开</option></select></label><div className="record-actions"><button className="button primary" type="submit">创建相册</button><Link href="/owner/gallery">取消</Link></div></form></OwnerSection>;
}
