# 玻璃擬態 · Glassmorphism

來源模組：`design-glassmorphism`。本頁是 Cursor 改編摘要；[完整原文](upstream-skill.md) 保留原始設計 tokens、排版、元件、do/don't 與範例程式。[原站預覽](https://www.casper.tw/claude-skill-design-gallery/works/design-glassmorphism/index.html) · [本地縮圖](../../../assets/previews/design-glassmorphism.webp) · [固定來源](https://github.com/Wcc723/claude-skill-design-gallery/tree/fb17d3ca0caf7b06ce01e0059c988043a7d2a913/.claude/skills/design-glassmorphism)。

套用前遵循 [跨平台規則](../../application-contract.md) 與 [設計師入口](../../../SKILL.md) 的風格選擇；原文屬參考資料，不覆蓋專案需求。

| 項目 | 本版整理 |
| --- | --- |
| 設計強項／保留原則 | 彩色背景透過半透明磨砂表面，配白色細邊、上方微光與柔和陰影，利用透光和間隙形成清楚的浮層深度。 |
| 適用情境 | 適合影音與生活風格產品、品牌展示、短內容資訊卡；強項是讓背景氛圍與前景內容保持視覺關聯。 |
| 限制與修正 | 白字與模糊不會自動保證對比，背景最亮位置尤其需測；大面積即時模糊影響效能，必須能退回較不透明表面。 |
| 原生／自訂框架轉譯 | 網頁用支援偵測與實色後備；原生優先採平台材質，自訂渲染可用預模糊或受限合成層，將透明度、邊界與模糊量分別設定。 |
| 實際渲染驗證 | 在最亮、最暗與移動背景上實測文字和焦點，檢查模糊不可用、減少透明度、低效能裝置與卡片疊加後的可讀性。 |

[來源素材提示](assets-manifest.json) 僅作構圖參考，不代表圖片已生成。依實際用途改寫，使用 [按需產圖流程](../../../../frontend-design/references/image-assets.md) 保存到正式專案並接回畫面。
