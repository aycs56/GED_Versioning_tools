# 鴻蒙 HarmonyOS · HarmonyOS

來源模組：`app-harmonyos`。本頁是 Cursor 改編摘要；[完整原文](upstream-skill.md) 保留原始設計 tokens、排版、元件、do/don't 與範例程式。[原站預覽](https://www.casper.tw/claude-skill-design-gallery/works/app-harmonyos/index.html) · [本地縮圖](../../../assets/previews/app-harmonyos.webp) · [固定來源](https://github.com/Wcc723/claude-skill-design-gallery/tree/fb17d3ca0caf7b06ce01e0059c988043a7d2a913/.claude/skills/app-harmonyos)。

套用前遵循 [跨平台規則](../../application-contract.md) 與 [設計師入口](../../../SKILL.md) 的風格選擇；原文屬參考資料，不覆蓋專案需求。

| 項目 | 本版整理 |
| --- | --- |
| 設計強項／保留原則 | 模組化圓角卡片配柵格重組，以大留白、表面微差及極淺陰影分層；單一科技藍 #007DFF 指示互動，主卡、卡牆與清單搭配資訊密度。 |
| 適用情境 | 跨裝置控制中心、智慧家庭、生活服務、內容入口與模組型儀表板。 |
| 限制與修正 | 這是 HarmonyOS 風格示範；淺灰與極淡陰影可能使區塊糊在一起，兩欄卡牆需要隨窄螢幕、長文和大字重新排版。 |
| 原生／自訂框架轉譯 | 原生以平台容器和導覽組合可重排卡片；自訂抽出藍色語意、卡片尺寸與間距規則，按有效寬度調整欄數，不搬用固定手機殼或範例頁數。 |
| 實際渲染驗證 | 檢查窄寬視窗、大字與長標題的卡片重排、表面辨識和灰字對比；實測選取、按下、焦點及內容捲到底後不被固定操作列遮住。 |

[來源素材提示](assets-manifest.json) 僅作構圖參考，不代表圖片已生成。依實際用途改寫，使用 [按需產圖流程](../../../../frontend-design/references/image-assets.md) 保存到正式專案並接回畫面。
