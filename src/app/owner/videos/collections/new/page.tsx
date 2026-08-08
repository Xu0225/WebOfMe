import type { Metadata } from "next";
import { OwnerSection } from "@/components/owner-section";
import { VideoBackButton } from "@/components/video-back-button";
import { createVideoCollection } from "@/modules/content/video-actions";

export const metadata: Metadata = { title: "新建视频集" };
export default function NewVideoCollectionPage() { return <OwnerSection active="videos" eyebrow="PRIVATE VIDEO / SET" title="新建视频集" description="例如：生活、工作、旅行、学习；视频集默认仅在私人空间内使用。"><form className="record-form" action={createVideoCollection}><label>视频集名称<input name="title" required maxLength={160} placeholder="例如：生活" /></label><label>视频集说明<textarea name="description" rows={4} maxLength={2000} placeholder="用一句话说明这组视频" /></label><div className="record-actions"><button className="button primary" type="submit">创建视频集</button><VideoBackButton /></div></form></OwnerSection>; }
