# UI/UX 規格（上版工具）

- 版本：v0.3（2026-12-01）
- 狀態：風格已由使用者選定為 Glassmorphism（官方示例 DataPulse）；HTML 設計 v1.1 `awaiting-user-confirmation`（見 `design/README.md`）

## 1. 風格選擇紀錄

| 項目 | 內容 |
| --- | --- |
| 專案／畫面範圍 | 上版工具全部畫面（本機網頁，桌面瀏覽器，Windows 為主） |
| 風格 id | 主風格：`pro-max-glassmorphism`（Glassmorphism） |
| 專案內參考 | `docs/ai-team/style-reference/pro-max-glassmorphism/reference.md` |
| 官方示例 | DataPulse（uupm-1）：https://uupm.cc/demo/saas-analytics-dashboard ；縮圖 `design/assets/ref-datapulse-saas-analytics.png` |
| 選擇依據 | 使用者於 2026-12-01 指定：設計稿改為 Glassmorphism，並以上述官方示例為視覺參考 |
| 輔助元素邊界 | **資料密集**：只用於 ReleaseTRM、SIT_UAT、環境表的表格區（低留白列高 32px、列 hover、固定表頭、欄寬拖曳；**表格內芯用不透明白底**，避免磨砂蓋過紅標）。**防誤觸**：只用於推送 UAT、覆蓋存檔、清除憑證（大按鈕、確認視窗、焦點框、狀態圖示＋文字）。其餘殼層（標題列、導覽、卡片、對話框、KPI 摘要）為磨砂玻璃＋極光底。 |
| 動效 | 卡片／按鈕 `transform`＋`opacity` 約 0.12–0.18s；主按鈕有藍浮影；`prefers-reduced-motion` 時全部取消；`prefers-reduced-transparency` 與不支援 `backdrop-filter` 時改實色白底。 |

## 2. 平台轉譯

- 目標框架：純 HTML／CSS／TypeScript（本機服務＋瀏覽器）；HTML 設計稿即近似最終畫面。
- 官方示例是行銷型 SaaS 儀表板，轉成桌面工作台：保留極光底、白亮邊、磨砂卡與 KPI 數字卡；**不**套用其大留白與行銷插畫。
- 字體：`Segoe UI` → `PingFang TC` → `Microsoft JhengHei` → `Noto Sans TC`；等寬用 `Cascadia Mono`／`Consolas`。
- 視窗：最小寬度 1280px、基準 1440×900；不做手機版。
- 識別：沿用 GED 標誌（`design/assets/ged-mark.svg`），字標「GED」用按下藍 `#0058C7`。

## 3. Tokens（摘要）

| Token | 值 |
| --- | --- |
| accent | `#0080FF`（hover `#2B91FF`、pressed／實心鈕 `#0058C7`、soft `rgba(0,128,255,.16)`） |
| 輔色 | 紫光 `#7A00E0`／`rgba(139,0,255,.14)`（導覽條與 KPI 光暈，不作主文字色） |
| CTA 綠 | `#15803D`（hover `#166534`、soft `#DCFCE7`） |
| 底色 | canvas `#EEF4FF`、極光疊加藍／紫／綠光暈、surface `rgba(255,255,255,.78)`、表格實色 `#FFFFFF` |
| 文字 | 主 `#0B1220`、次 `#3D4A5C`、三 `#6B7789` |
| 邊線 | 玻璃亮邊 `rgba(255,255,255,.62)`、表格內線 `rgba(15,23,42,.08)` |
| 圓角 | 控制 10–12px／卡片 16–20px／對話框 24px |
| 模糊 | `blur(18px) saturate(160%)`；按鈕／提示 `blur(12px)` |
| 表格列高 | 32px（密度輔助），表頭 36px |
| 焦點框 | 3px `#0058C7`＋白內隔；危險操作維持防誤觸 |

實心主按鈕與 CTA 不用過亮的 `#0080FF` 當字色底，改用 `#0058C7`／`#15803D`，以達到文字對比 4.5:1。

## 4. 狀態不只靠顏色

每個狀態同時有圖示、文字與顏色（已推送／已填 UAT No.／尚未有 UAT No.／dry-run／紅底空缺欄等）。標題列與導覽用實際 SVG 圖示，不用 emoji 當唯一圖示。

## 5. 畫面清單與要求對應

見 `design/README.md` 的 PM 需求覆蓋對照表。v1.1 為視覺重繪，功能錨點與 v1.0 相同。
