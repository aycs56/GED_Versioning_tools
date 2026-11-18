# UI/UX 規格（上版工具）

- 版本：v0.1（2026-11-18）
- 狀態：風格已由使用者選定；HTML 設計 `awaiting-user-confirmation`（見 `design/README.md`）

## 1. 風格選擇紀錄

| 項目 | 內容 |
| --- | --- |
| 專案／畫面範圍 | 上版工具全部畫面（本機網頁，桌面瀏覽器，Windows 為主） |
| 風格 slug | 主風格：`app-fluent`（Microsoft Fluent 2，企業桌面風） |
| 選擇依據 | 使用者在 AskQuestion 選「1. Fluent 2 企業桌面風（推薦；表格區借用 3 的密度，推送區採用 5 的防誤觸規則）」，2026-11-18 |
| 輔助元素邊界 | **資料密集（來自 `data-dense-dashboard`）**：只用於 `ReleaseTRM`、`SIT_UAT`、環境表的表格區，包含低留白列高、列 hover 高亮、固定表頭。**防誤觸（來自 `accessible-and-ethical`）**：只用於會改變外部系統或覆蓋資料的操作（推送 UAT、覆蓋存檔、清除憑證），包含大型按鈕、確認視窗、3px 焦點框、狀態文字加圖示。其餘畫面保持 Fluent 風格，不再混入其他風格。 |
| 動效 | 只使用 Fluent 內建的 `transform`／`opacity` 過場（0.12~0.18s）；不加裝飾性動效；`prefers-reduced-motion` 時全部取消。 |

## 2. 平台轉譯

- 目標框架：純 HTML／CSS／TypeScript（方案 A：本機服務＋瀏覽器介面），HTML 設計稿即近似最終畫面。
- 原生 Mica／Acrylic 以**實色**替代（材質透明度只用於最上層浮層，文字一律坐在不透明底色上），避免表格與輸出文字對比不足。
- 字體：`Segoe UI Variable`、`Segoe UI`、`Microsoft JhengHei`；輸出預覽與腳本使用 `Cascadia Mono`、`Consolas`。
- 視窗：最小寬度 1280px、基準 1440×900；不做手機版。

## 3. Tokens（摘要）

| Token | 值 |
| --- | --- |
| accent | `#0067C0`（hover `#005A9E`、pressed `#004C8C`、tint `rgba(0,103,192,.12)`） |
| 底色 | canvas `#F3F2F1`、surface `#FFFFFF`、subtle `#FAF9F8` |
| 文字 | 主 `#201F1E`、次 `#605E5C` |
| 邊線 | `#D2D0CE`、soft `rgba(0,0,0,.06)` |
| 狀態色 | 成功 `#0F7B0F`、警告 `#9D5D00`（底 `#FFF4CE`）、錯誤 `#B10E1C`（底 `#FDE7E9`）、資訊 = accent |
| 圓角 | 4 / 8 / 12px |
| 間距 | 4 / 8 / 12 / 16 / 24 / 32px |
| 表格列高 | 32px（密度輔助），表頭 36px |
| 焦點框 | 3px accent 外框＋2px 白色內隔（推送區與全站鍵盤焦點一致） |

## 4. 狀態不只靠顏色

每個狀態同時有圖示、文字與顏色：「本次上版」（✔）、「灰色：本次無版號」（—）、「有版號但未推 UAT」（⚠）、「dry-run 已預覽」（◐）、「已推送」（✔ 已推送）、「推送失敗」（✖）。

## 5. 畫面清單與要求對應

見 `design/README.md` 的 PM 需求覆蓋對照表。
