import type { Metadata } from "next";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { DiaryEditor } from "@/components/diary-editor";
import { createDiary } from "@/modules/content/actions";

export const metadata: Metadata = { title: "新建日记" };
export const dynamic = "force-dynamic";

function localDateTime() { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); }

export default function NewDiaryPage() { return <OwnerSection active="diary" eyebrow="PRIVATE JOURNAL / NEW" title="写一篇日记" description="保存后默认仅自己可见，不会进入任何 AI 知识库。"><form className="record-form diary-record-form" action={createDiary}><DiaryEditor initial={{ title: "未命名日记", recordedAt: localDateTime(), mood: "", tags: "", body: "" }} /><div className="record-actions"><button className="button primary" type="submit">保存日记</button><Link href="/owner/diary">取消</Link></div></form></OwnerSection>; }
