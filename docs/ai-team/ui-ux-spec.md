# UI/UX 規格（上版工具）

- 版本：v0.2（2026-11-23）
- 狀態：風格已由使用者選定為 HarmonyOS；HTML 設計 `awaiting-user-confirmation`（見 `design/README.md`）

## 1. 風格選擇紀錄

| 項目 | 內容 |
| --- | --- |
| 專案／畫面範圍 | 上版工具全部畫面（本機網頁，桌面瀏覽器，Windows 為主） |
| 風格 id | 主風格：`casper-app-harmonyos`（鴻蒙 HarmonyOS） |
| 專案內參考 | `docs/ai-team/style-reference/casper-app-harmonyos/reference.md` |
| 選擇依據 | 使用者於 2026-11-23 提供原站預覽連結：https://www.casper.tw/claude-skill-design-gallery/works/app-harmonyos/index.html |
| 輔助元素邊界 | **資料密集**：只用於 ReleaseTRM、SIT_UAT、環境表的表格區（低留白列高 32px、列 hover、固定表頭、欄寬拖曳）。**防誤觸**：只用於推送 UAT、覆蓋存檔、清除憑證（大按鈕、確認視窗、焦點框、狀態圖示＋文字）。其餘畫面保持 HarmonyOS 通透卡片與單一科技藍。 |
| 動效 | 卡片／按鈕 `transform`＋`opacity` 約 0.12–0.16s；主按鈕可有輕量藍影；`prefers-reduced-motion` 時全部取消。 |

## 2. 平台轉譯

- 目標框架：純 HTML／CSS／TypeScript（本機服務＋瀏覽器）；HTML 設計稿即近似最終畫面。
- 不做手機殼模擬；把 HarmonyOS 的卡片、科技藍、通透留白轉成桌面工作台版面。
- 字體：`HarmonyOS Sans`（有則用）→ `PingFang TC` → `Microsoft JhengHei`；等寬用 `Cascadia Mono`／`Consolas`。
- 視窗：最小寬度 1280px、基準 1440×900；不做手機版。

## 3. Tokens（摘要）

| Token | 值 |
| --- | --- |
| accent | `#007DFF`（hover `#1A8BFF`、pressed `#0066D6`、soft `#E5F1FF`、tint `rgba(0,125,255,.08)`） |
| 底色 | canvas `#F1F3F5`、surface `#FFFFFF`、subtle `#F7F8FA` |
| 文字 | 主 `#0D0D0D`、次 `#5A6066`、三 `#9AA0A6` |
| 邊線 | `#ECEEF1` |
| 圓角 | 控制 10px／卡片 16–20px／對話框 24px |
| 陰影 | 極淺雙層（約 4–8% 黑）；主 CTA 可用藍浮影 |
| 表格列高 | 32px（密度輔助），表頭 36px |
| 焦點框 | 3px accent＋白內隔；危險操作維持防誤觸 |

## 4. 狀態不只靠顏色

每個狀態同時有圖示、文字與顏色（已推送／已填 UAT No.／尚未有 UAT No.／dry-run／紅底空缺欄等）。

## 5. 畫面清單與要求對應

見 `design/README.md` 的 PM 需求覆蓋對照表。
