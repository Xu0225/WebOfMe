import Link from "next/link";
import { OwnerSection } from "@/components/owner-section";
import { getAnalyticsSummary } from "@/modules/content/analytics-service";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const data = await getAnalyticsSummary();
  const dailyMax = Math.max(...data.daily.map((item) => item.views), 1);
  return <OwnerSection active="analytics" eyebrow="PRIVACY-FIRST ANALYTICS" title="访问分析" description="只统计公开页面的每日聚合访问次数，不保存访客身份、IP、设备或搜索内容。"><div className="analytics-summary"><article><strong>{data.total}</strong><span>近 30 天页面访问</span></article><article><strong>{data.paths.length}</strong><span>有访问的公开路径</span></article><article><strong>{data.daily.length}</strong><span>有访问记录的日期</span></article></div><section className="analytics-panel"><header><h2>每日趋势</h2><small>UTC / 最近 30 天</small></header>{data.daily.length ? <div className="analytics-chart">{data.daily.map((item) => <div key={item.day} title={`${item.day} · ${item.views} 次`}><i style={{ height: `${Math.max(item.views / dailyMax * 100, 5)}%` }} /><span>{item.day.slice(5)}</span></div>)}</div> : <p className="empty-state">还没有访问数据。公开页面产生访问后会显示在这里。</p>}</section><section className="analytics-panel"><header><h2>热门公开页面</h2><small>不含查询参数</small></header>{data.paths.length ? <div className="analytics-paths">{data.paths.map((item, index) => <article key={item.path}><span>{String(index + 1).padStart(2, "0")}</span><Link href={item.path}>{item.path}</Link><strong>{item.views}</strong></article>)}</div> : <p className="empty-state">暂无热门页面。</p>}</section><p className="analytics-privacy">访客启用 Do Not Track 时不会发送统计；已登录所有者的访问也不会计数。数据按“日期 + 路径”聚合，无法还原单个访客行为。</p></OwnerSection>;
}
