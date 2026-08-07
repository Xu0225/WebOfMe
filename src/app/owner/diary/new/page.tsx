import type { Metadata } from "next";
import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { createDiary } from "@/modules/content/actions";

export const metadata: Metadata = { title: "新建日记" };
export const dynamic = "force-dynamic";

function localDateTime() { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); }

export default function NewDiaryPage() { return <OwnerSection active="diary" eyebrow="PRIVATE JOURNAL / NEW" title="写一篇日记" description="保存后默认仅自己可见，不会进入任何 AI 知识库。"><form className="record-form" action={createDiary}><label htmlFor="title">标题</label><input id="title" name="title" defaultValue="未命名日记" maxLength={160} required/><div className="field-grid"><label>记录时间<input name="recordedAt" type="datetime-local" defaultValue={localDateTime()} /></label><label>心情（可选）<input name="mood" maxLength={32} placeholder="例如：平静"/></label></div><label htmlFor="tags">标签</label><input id="tags" name="tags" maxLength={1000} placeholder="生活，学习，灵感"/><label htmlFor="body">正文</label><textarea id="body" name="body" rows={16} placeholder="记录此刻的想法…"/><div className="record-actions"><button className="button primary" type="submit">保存日记</button><Link href="/owner/diary">取消</Link></div></form></OwnerSection>; }
