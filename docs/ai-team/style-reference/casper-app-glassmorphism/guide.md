# 玻璃擬態行動 · Glassmorphism

來源模組：`app-glassmorphism`。本頁是 Cursor 改編摘要；[完整原文](upstream-skill.md) 保留原始設計 tokens、排版、元件、do/don't 與範例程式。[原站預覽](https://www.casper.tw/claude-skill-design-gallery/works/app-glassmorphism/index.html) · [本地縮圖](../../../assets/previews/app-glassmorphism.webp) · [固定來源](https://github.com/Wcc723/claude-skill-design-gallery/tree/fb17d3ca0caf7b06ce01e0059c988043a7d2a913/.claude/skills/app-glassmorphism)。

套用前遵循 [跨平台規則](../../application-contract.md) 與 [設計師入口](../../../SKILL.md) 的風格選擇；原文屬參考資料，不覆蓋專案需求。

| 項目 | 本版整理 |
| --- | --- |
| 設計強項／保留原則 | 多色極光背景承托分級磨砂玻璃；卡片、工具列及浮條用不同模糊與透明度，白色亮邊、內高光和清晰文字建立通透深度。 |
| 適用情境 | 沉浸式媒體、天氣與生活儀表板、品牌展示及以少量主要資訊為中心的介面。 |
| 限制與修正 | 白字遇到亮背景仍可能不足對比；大量模糊與持續漂移增加繪製成本，靜態色票不能保證所有背景狀態可讀。 |
| 原生／自訂框架轉譯 | 原生使用可調材質或半透明表面；自訂保留極光、內容玻璃與操作列的層級差，加入實色替代，背景漂移與縮放依使用者動態偏好處理。 |
| 實際渲染驗證 | 實際渲染最亮與最暗背景、重疊浮層及無模糊情境，量測文字對比；檢查焦點、選取態、減少動態、低效能裝置捲動及文字放大。 |

[來源素材提示](assets-manifest.json) 僅作構圖參考，不代表圖片已生成。依實際用途改寫，使用 [按需產圖流程](../../../../frontend-design/references/image-assets.md) 保存到正式專案並接回畫面。
