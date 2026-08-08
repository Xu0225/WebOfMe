import type { Metadata } from "next";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { createVideoCollection } from "@/modules/content/video-actions";

export const metadata: Metadata = { title: "新建视频分类" };
export default function NewVideoCollectionPage() { return <OwnerSection active="videos" eyebrow="PRIVATE VIDEO / COLLECTION" title="新建视频分类" description="例如：生活、工作、旅行、学习；分类默认仅在私人空间内使用。"><form className="record-form" action={createVideoCollection}><label>分类名称<input name="title" required maxLength={160} placeholder="例如：生活" /></label><label>分类说明<textarea name="description" rows={4} maxLength={2000} placeholder="用一句话说明这组视频" /></label><div className="record-actions"><button className="button primary" type="submit">创建分类</button><Link href="/owner/videos">取消</Link></div></form></OwnerSection>; }
