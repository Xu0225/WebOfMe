import type { Metadata } from "next";
import { OwnerSection } from "@/components/owner-section";
import { VideoUploader } from "@/components/video-uploader";
import { getVideoCollections } from "@/modules/content/video-actions";

export const metadata: Metadata = { title: "上传视频" };
export const dynamic = "force-dynamic";

export default async function UploadVideoPage() { const collections = await getVideoCollections(); return <OwnerSection active="videos" eyebrow="PRIVATE VIDEO / UPLOAD" title="上传视频" description="视频文件保存在本机媒体目录，上传后仅你自己可以观看。"><VideoUploader collections={collections} /></OwnerSection>; }
