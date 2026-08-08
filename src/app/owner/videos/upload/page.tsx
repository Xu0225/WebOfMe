import type { Metadata } from "next";
import { OwnerSection } from "@/components/owner-section";
import { VideoUploader } from "@/components/video-uploader";
import { VideoBackButton } from "@/components/video-back-button";
import { getVideoCollections } from "@/modules/content/video-actions";

export const metadata: Metadata = { title: "上传视频" };
export const dynamic = "force-dynamic";

export default async function UploadVideoPage() { const collections = await getVideoCollections(); return <OwnerSection active="videos" eyebrow="PRIVATE VIDEO / UPLOAD" title="上传视频" description="视频文件保存在本机媒体目录，上传后仅你自己可以观看。"><div className="section-toolbar"><VideoBackButton className="back-action" /></div><VideoUploader collections={collections} /></OwnerSection>; }
