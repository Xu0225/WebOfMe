export const themes = [
  { id: "cyber", label: "Cyber Obsidian", description: "青色网格与克制赛博感", swatch: "cyber" },
  { id: "minimal", label: "Midnight Minimal", description: "纯粹黑灰与冷蓝强调", swatch: "minimal" },
  { id: "system", label: "跟随系统", description: "适合阅读的明亮中性色", swatch: "system" },
  { id: "spider", label: "Spider-Verse 蜘蛛英雄", description: "红蓝高对比、蛛网与漫画张力", swatch: "spider" },
  { id: "knight", label: "Dark Knight 暗夜骑士", description: "黑金、月光与哥特城市感", swatch: "knight" },
  { id: "anime", label: "Anime Dream 二次元", description: "粉紫天空、柔光与轻盈卡片", swatch: "anime" },
] as const;

export type Theme = (typeof themes)[number]["id"];

export function isTheme(value: string | null): value is Theme {
  return themes.some((item) => item.id === value);
}
