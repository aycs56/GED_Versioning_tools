# UI/UX 規格（上版工具）

## S05／US-07-PROD　輸出 ⑦

[v3.20](design/screenshots/trm-prod-v320.png) 沿用下列 button、data-table、alert 決策。每單標題右側複製該單補填通知，每個 Job 右側複製重跑訊息。無區段時仍可複製 Job 名稱。載入中清除上次結果，無漏填或無法讀取的工單不提供複製。兩者都是純文字剪貼簿操作。

2026-12-31 對照 [v3.19](design/design-handoff.md) 及 ui-component-demo 的目錄與 component-pattern-library.html，開啟以下 Atlas 來源並在 Chrome 操作共用範例。

- [tabs](https://huangchiyu.com/Vibe-UI-Atlas/components/tabs/) 沿用 navigation-disclosure。第七個頁籤和流程圖共用入口，切換時不自動查詢。
- [button](https://huangchiyu.com/Vibe-UI-Atlas/components/button/) 與 [link](https://huangchiyu.com/Vibe-UI-Atlas/components/link/) 沿用 action-feedback。藍色實心按鈕用來檢查，連結開啟對應單號，保留本頁結果。
- [data-table](https://huangchiyu.com/Vibe-UI-Atlas/components/data-table/) 沿用 data-and-media。每張有問題的工單只顯示一個區塊，單號連結固定在區塊頂部一次。下方逐列顯示 SubSystem、PROD BUILD #，清單可捲動，無需選取或編輯。
- [alert](https://huangchiyu.com/Vibe-UI-Atlas/components/alert/)、[empty-state](https://huangchiyu.com/Vibe-UI-Atlas/components/empty-state/) 與 [progress-indicator](https://huangchiyu.com/Vibe-UI-Atlas/components/progress-indicator/) 沿用 feedback-and-recovery。行內提示保留目前張數、缺漏、略過或未完成原因。缺單提示回第 ② 步，執行時停用按鈕，失敗可重查，狀態不只靠顏色。

## 機器維護 v3.2

2026-12-21 核對 Atlas、共用 HTML 元件庫及專案原型。沿用 Glassmorphism，畫面與渲染證據見[設計交接](design/design-handoff.md)。S13 為使用者指定的獨立引導畫面，一次只開一個步驟，返回保留草稿，取消回模板。未建立另一份對應檔。

| 元件及共用模式 | 專案操作 |
| --- | --- |
| [Context Menu](https://huangchiyu.com/Vibe-UI-Atlas/components/context-menu/)、[Menu Button](https://huangchiyu.com/Vibe-UI-Atlas/components/menu-button/) · command-menu | 右鍵、聚焦列號後按 Enter 或選列再按工具列新增。上下方向鍵、Esc、點外部與還原焦點。 |
| [Stepper](https://huangchiyu.com/Vibe-UI-Atlas/components/stepper/)、[Select](https://huangchiyu.com/Vibe-UI-Atlas/components/select/)、[Number Input](https://huangchiyu.com/Vibe-UI-Atlas/components/number-input/) · picker-range | 順序填寫、區段和同表機器切換、輸出排序。區段為目前模板的短清單，使用原生選擇。 |
| [Text Field](https://huangchiyu.com/Vibe-UI-Atlas/components/text-field/)、[Textarea](https://huangchiyu.com/Vibe-UI-Atlas/components/textarea/) · labeled-input，[Checkbox](https://huangchiyu.com/Vibe-UI-Atlas/components/checkbox/) · input-and-choice | 範例常駐，腳本可多行。停啟與退版分開處理。 |
| [Button](https://huangchiyu.com/Vibe-UI-Atlas/components/button/) · action-feedback，[Alert](https://huangchiyu.com/Vibe-UI-Atlas/components/alert/) · feedback-and-recovery | 錯誤聚焦到待補欄位，完成畫面可前往新增列。 |
| [Search Field](https://huangchiyu.com/Vibe-UI-Atlas/components/search-field/) · search-filter-list，[Data Table](https://huangchiyu.com/Vibe-UI-Atlas/components/data-table/) · data-and-media | S13 搜尋環境或只看已填寫。S14 可查詢、清除篩選、展開多筆及返回原表。即時讀取所有機器，獨立於當次上版篩選。 |

- 版本：v0.3（2026-12-01）
- 狀態：風格已由使用者選定為 Glassmorphism（官方示例 DataPulse）；HTML 設計 v1.1 **已確認**（見 `design/README.md`）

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

## D39｜v1.2 S08 設計決策（2026-12-02）

- 沿用 v1.1 Glassmorphism，不重選風格。只調整 S08 檔案 Popup 及流程；產品框架維持 vanilla HTML/JS＋Node。
- 元件來源已於 2026-12-02 讀取 canonical Atlas 頁面與本機 catalog：`select` https://huangchiyu.com/Vibe-UI-Atlas/components/select/ → `picker-range`；`text-field` https://huangchiyu.com/Vibe-UI-Atlas/components/text-field/ → `labeled-input`；`confirmation-dialog` https://huangchiyu.com/Vibe-UI-Atlas/components/confirmation-dialog/ → `action-feedback`。彈窗採 `multi-field-dialog` 的阻擋背景、焦點與退出契約。Atlas 頁面可存取，本機 library 已以 Chromium 開啟；不宣稱逐像素複製 Atlas。
- 選擇契約：原生 select 只可選已存在檔案；搜尋欄縮小檔名選項，避免長清單難找；選取不直接開檔。原生選單使用瀏覽器箭頭與鍵盤模型，不另製選單套件。
- 檔名契約：文字 input＋外部不可編輯 `.gedrel`，12px 間距；允許貼上完整檔名但只保留一次副檔名。錯誤放欄位旁，不用 toast 代替可恢復錯誤。
- 對話框：600px 寬、max-width 92vw、max-height 88vh；Header 24/28/16px，Body 左右 28px，Footer 20/28px；欄位及按鈕 44px；字型沿用 Segoe UI／Microsoft JhengHei。參考 1440×900、最低 1280×800、DPR 1。
- 視覺規則：modal #f8fbff，主文字 #0b1220，輔助／副檔名 #475569，位置底 #eaf0f8，欄位底 #fff／邊線 #718096，focus #0058c7 3px 外框。固定副檔名與圖示不覆蓋欄位邊線／焦點。
- 狀態：清單 ready/loading/empty/error/no-results/selected；save empty/invalid/saving/success/error；overwrite return/cancel/confirm；dirty-open return/replace；corrupt-file error。取消與 Escape 保持文件狀態並返回觸發點；背景 inert、Tab 留在視窗。覆蓋焦點預設「返回修改」。
- 素材：位置圖示使用既有 SVG `#i-folder`（22px），Header 使用既有 `assets/ged-mark.svg`。目標產品 `app/index.html`；尚未套用。檔案列表與結果由本機 API 替換示範物件，不能把 historyDemo 打包進產品。
- 設計專用：`#historyReview`、`#historyFlow`、狀態切換鈕及 historyDemo → exclude；Popup、標籤、提示、狀態與固定位置區 → keep；範例路徑／檔案資料 → replace with server data。正式產品不含「設計說明」或故障模擬鈕。
- 文案：speak-human-tw 已校對本次所有 Popup 標題、欄位、按鈕、placeholder、aria 提示、錯誤／成功訊息；保留 version history、.gedrel、Token 及動作意義。
- 網站 SEO：本機內部應用及本機設計預覽，不新增公開索引頁／SEO 文案或部署。

## v1.5｜檔名快速選單（2026-12-02，現行待確認版本）

- 使用者要求：儲存名稱輸入框下方列出 version history 的檔案選項，點選直接修改輸入框文字，仍可手動改名。同名提示及覆蓋確認保留。
- Canonical HTML SHA-256 `6F8B5895F80C1B5007F15BD0BA92A383BE38A8902600CFEF7C45E67BDF02E659`；PM 新需求覆核 passed。使用者尚未確認此可見版本，不得沿用 v1.4 為已確認。
- 對應 #saveName（autocomplete／combobox）、#historySuggestions（listbox，max-height 156px）、#suggestionStatus、#nameConflict；點選只填入 stem，不開檔、不儲存；可自行輸入新名稱，方向鍵／Enter 選取，Escape 收合選單，再按 Escape 關 Popup。
- 元件：Atlas autocomplete（https://huangchiyu.com/Vibe-UI-Atlas/components/autocomplete/，2026-12-02 已讀）→ 本機 catalog picker-range，保留自由輸入與零結果契約，不使用限制既有值的 combobox 語意。Web ARIA 仍以 combobox 呈現自動完成，aria-autocomplete=list。
- QA：37 項設計斷言通過（含滑鼠帶入、不立即保存、繼續改名、鍵盤帶入、原 33 項）。圖片 v15-S08-suggestions.png／v15-S08-save.png／v15-S08-overwrite.png 等；Designer 已查看完整選單、固定副檔名與同名提示，無重疊。speak-human-tw 已檢查新增提示，主色與可讀性沿用 v1.4。
- 此為使用者新增功能範圍，保守計入同位置 ledger 第 3/3 次；後續不進行自主美化。必要功能修正／使用者新要求以其授權及實際問題處理，不能用新 ID 重置美化次數。
- 工程沿用前節尺寸、圖示、焦點及 keep/replace/exclude；候選檔名必須來自真實目錄 API，所有示範資料與狀態工具排除。

### S08 v1.7 元件變更

開啟的獨立搜尋＋原生 select 由單一 editable combobox 取代；自由輸入只作關鍵字，僅可選既有項目。輸入與選單同左緣、同寬，44px 控制項與選項、156px 清單上限；箭頭使用 SVG，右側留 52px 避免文字碰圖示。點取消前不在 blur 事件收合清單，避免按鈕在按下與放開之間位移。儲存選單沿用 v1.6，input 與 list 都在 CSS Grid 第一欄。
