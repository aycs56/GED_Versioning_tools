# HTML 設計稿交接紀錄

## 現行 S01 Header｜v1.8（2026-12-02）

「上版服務與功能對照」位於「匯入 Google Sheet」右側。滑鼠或 Enter 會在新分頁開啟指定的 Lark Wiki，原分頁可繼續編輯。已審設計來源為 `dd2bf8f`，產品來源為 `1fb208d9`，視覺交檢為 `2e3fb0ab`。本次整合保留主專案原有的實心按鈕，只加入此入口。US-10 雲端存送仍依 D12 延後。

目前主專案的操作驗收與兩種尺寸畫面見 [D40 驗收紀錄](../qa/header-reference-link-acceptance.md)；[設計交接](design-handoff.md#s01-header-v18)說明標籤、網址、鍵盤與保留控制項。[原已審 Header 焦點圖](screenshots/header-reference-link-v1.png)作為歷史來源；現行工作區 canonical 的位元組雜湊見 `../qa/header-main-results.json`，證據保留清單見 `../artifacts.json`。

## v1.1 風格基線與歷史交接

| 項目 | 內容 |
| --- | --- |
| 設計檔 | [`release-tool-design.html`](release-tool-design.html)（單一檔案，可直接用瀏覽器開啟；GED 標誌為相對路徑 `assets/ged-mark.svg`） |
| 版本 | **v1.1**（內容雜湊 SHA-256 前 16 碼：`DA4F833B8E0AC572`，若之後修改此檔，需重新計算並記錄）。v1.1 變更：視覺改為 Glassmorphism（官方示例 DataPulse）；功能、畫面 ID、需求錨點維持 v1.0。v1.0 變更：HarmonyOS 視覺（雜湊 `792D94C120F54D6C`，已由本次取代）。v0.11 變更：D33（標題列檔名可編輯）。v0.10 變更：D32（UAT No. 可手動輸入＋SIT 有值時空缺標紅）。v0.9 變更：D28～D30 紅標與來源 Jira；D31 模板清單「開啟資料夾」。v0.7 變更：三個資料表格欄寬可拖曳自訂、雙擊還原（D27）。v0.6 變更：ReleaseTRM「複製為 Jira 格式」（D25）、模板清單、儲存可覆蓋或另存（D26）。v0.5 變更：DB 類列沒有腳本時警示（D23）；「上版日期」改為核取方塊「此次需上版」，預設勾選（D24）。v0.4 變更：勾選的環境可編輯該環境要上的腳本文字，只上一部分（D22）。v0.3 變更：移除 SIT_UAT「不退版」「本次不上版」欄，環境表每列新增「支援退版」，腳本環境選項改為只列環境表有對應機器的 Farm（D20、D21）。v0.2 變更：ReleaseTRM 預設模板與貼上取代整區（D18）、腳本依 Farm 勾選環境（D17）、SIT_UAT 96 列與 36 個環境表 1,001 列改用指定 Sheet 的真實內容（D19，主機網址已遮罩、不含帳密） |
| 風格 | Glassmorphism（`pro-max-glassmorphism`）＋ DataPulse 極光底；表格區資料密集、推送區防誤觸（見 `../ui-ux-spec.md`） |
| 需求版本 | `request-prompt.md` v1.3、`functional-requirements.md` v0.2、`user-stories.md` |
| 狀態 | **`confirmed`**（v1.1 Glassmorphism；PM 功能覆蓋沿用下方對照表） |
| 渲染環境 | Microsoft Edge（Chromium）1440×900；v1.1 截圖檔名以 `v11-` 開頭，放在 `screenshots/`。舊檔為 v1.0／更早歷史證據 |
| 目標框架 | 純 HTML／CSS／TypeScript（本機服務＋瀏覽器介面）；設計稿以 vanilla JS 模擬行為 |

## 1. 如何檢視

1. 用 Edge 或 Chrome 直接開啟 `release-tool-design.html`。
2. 左側「操作指南」的「使用者流程圖」包含四個階段，可點選入口開啟對應工具。輸出畫面的六個頁籤依序標示 ①、➁、➂、④、⑤、⑥。原有的色票及畫面 ID 表保存在設計稿的[設計參考](release-tool-design.html#flow-review)。
3. 建議的操作順序：ReleaseTRM 點選 A2 貼上 → SIT_UAT 看狀態，對要上的列按「推送到 UAT…」→ 環境表看 Comment 欄 → 輸出看預覽、阻擋與複製。
4. 標題列的「開啟舊檔」、「儲存」、「匯入 Google Sheet」各有對話框。「上版服務與功能對照」直接開啟新分頁。

## 2. 模擬與限制（設計稿 ≠ 最終功能）

| 項目 | 設計稿行為 | 正式版 |
| --- | --- | --- |
| Jenkins 回應 | 對話框下拉「模擬觸發成功／401」（標示為設計稿示範） | 沒有此選項；dry-run 預設，真實觸發另需授權 |
| 檔案存取 | 只顯示對話框流程，不實際讀寫檔案 | `showSaveFilePicker`（Chrome／Edge），其他瀏覽器改下載；先驗證再寫入並保留 `.bak` |
| 匯入 | 靜態報告 | 讀取 Google Sheet 匯出檔 |
| 輸出內容 | 以去識別化的假資料即時產生，格式依兩份真實樣本 | 與黃金樣本逐項比對 |
| 模板 | 審批訊息＋面板／表頭／Weblogic 列格式可編輯並可還原預設 | 與產品相同 |
| 環境順序 | 以排序數字輸入 | 加入拖曳排序 |
| 表格元件 | 簡易表格＋contenteditable，展示貼上與驗證 | 以 spike T1 選定表格元件後實作（Excel 式選取、填滿、復原） |
| 動效 | 只有 0.18s 的畫面淡入；`prefers-reduced-motion` 會關閉 | 相同 |

## 3. PM 需求覆蓋檢查

檢查者：PM 角色（此流程由 AI 團隊代行，**請使用者以自己的眼光再檢視**）。檢查對象：目前的 User Stories 與條件式需求。

| 項目 | 內容 |
| --- | --- |
| v1.1 覆核日期 | 2026-12-01 |
| HTML 雜湊 | `DA4F833B8E0AC572` |
| 範圍 | 視覺重繪（Glassmorphism）；功能／流程／狀態／錨點與 v1.0 相同 |
| 結果 | **passed**（功能覆蓋不因換皮失效；新增 KPI 摘要卡只反映既有統計，不新增需求） |
| 視覺 | 待使用者確認本版本畫面 |

| 功能／User Story | 預期結果與必要狀態 | 設計稿畫面／控制項 | 覆蓋／差異 | 後續 |
| --- | --- | --- | --- | --- |
| US-01 貼上 ReleaseTRM（A2、F 自動、N/A、多腳本、`302.0`→`302`、區段標題） | 從 A2 貼上、保留換行、F 自動算出 | S02：`#rtGrid`、真實貼上事件已用 Edge 驗證；狀態欄顯示「已對應／SIT_UAT 無此列／區段標題／E 欄含非數字」（D34：不做「A 欄不是 Dev 開頭」檢查） | 已覆蓋 | — |
| US-02 腳本欄（FR-2） | `N/A`＝不傳；多腳本照文字 | S02 C 欄、S03 J 欄、S09 對話框「不傳 LIST_FILE」 | 已覆蓋 | — |
| US-03 SIT_UAT 本次清單（D6） | 同名 SIT job 才上版；灰色列；未對應清單與一鍵新增 | S03 狀態欄、灰字列、頂部警示＋`新增對應列`；`只看本次上版` | 已覆蓋 | — |
| US-03/04 有版號未推 UAT（D14 警示、D21 移除勾選） | 沒有「本次不上版」；有版號就上版；未推列警示並阻擋輸出 | S03 ⚠ 警示、S05 阻擋訊息（已移除「本次不上版」欄） | 已覆蓋 | — |
| US-04 推送 UAT（D4、D5、D11） | 參數 `BUILD_NUMBER`／`LIST_FILE`、觸發前最新建置、非 SUCCESS 警示、重複觸發二次確認、dry-run | S09：`#modal`（請求、參數、`#31 ✖ FAILURE` 警示、再次推送勾選確認） | 已覆蓋；失敗（401）只以 toast 顯示 | 失敗畫面細節在實作時補（HTTP 狀態、訊息摘要） |
| US-05 UAT 版號、退版號 | 顯示 G／H、`X` 不退版、可手動覆寫 | S03 G／H 欄（已移除「不退版」欄）、S04 每列「支援退版」勾選與退版欄顯示 X（D20） | **部分**：退版號欄是唯讀，手動覆寫與原值記錄未畫 | 見差異 PM-1 |
| US-06 環境表維護（D16） | 指向 SIT_UAT 列、群組、Weblogic、Comment 自動帶入腳本、Farm 合併、名稱規則 | S04：清單（CN／VN／OTHER／其他）、`新增環境表`／`複製`對話框驗證名稱、Comment 欄「來自腳本」 | 已覆蓋；環境表沒有刪除或排序控制 | 見差異 PM-2 |
| US-07 輸出環境選擇與排序 | 勾選、排序數字、有內容標示、輸出前檢查 | S05 `#outEnvs`、阻擋與警告訊息 | 已覆蓋；拖曳排序用數字輸入代替 | 實作時加拖曳 |
| US-08 Jira Wiki 輸出與模板 | 一般／獨立 Weblogic、預覽、字元數、依環境複製、審批訊息模板；D36 獨立標籤同名併 panel；D38 Farm 拖曳排序 | S05 預覽、`#outEnvs` 拖曳、`依環境分別複製…`、獨立模式 callout、`模板與審批訊息`頁（含面板／列格式） | 已覆蓋 | — |
| US-09 儲存／另存／開啟 | 狀態指示、覆蓋確認、`.bak`、不含憑證、未存變更警示 | S08：標題列、各對話框 | 已覆蓋 | 自動暫存延後 |
| US-10 Lark | 第一版不做（D12） | 設定頁灰色說明卡 | 符合延後決議 | — |
| US-11 匯入 | 一次性、唯讀、報告、略過憑證 | S07 匯入報告 | 已覆蓋；「檢視 3 列」的明細畫面未畫 | 見差異 PM-4 |
| ReleaseTRM 預設模板（D18） | 起始內容＝Sheet 模板（77 列：分區標題、表頭列、DEV／SIT job、Script）；貼在 A2 取代整區；載入／存為預設模板；表頭列與區段標題不當 job | S02：`載入預設模板`、`存為預設模板…`、狀態徽章「使用預設模板／已修改」、表頭列與區段列樣式；貼上測試：貼在第一格後由 77 列變為貼入的 2 列 | 已覆蓋；取代前「已有版號需確認」只在載入模板時示範 | 貼上取代前確認在實作時補 |
| 腳本依 Farm 勾選環境（D17） | 每份腳本可勾「環境表有對應機器」的 Farm、預設不勾、未勾不輸出、未勾提示 | S03 新欄「腳本要上的環境」、S12 對話框（只列環境表有對應機器的 Farm，顯示所屬環境表與機器名稱，全選／全不選；無對應時顯示提示）、S04 未勾選 Farm 的列顯示「此環境未勾選，不輸出」、S05 警示 | 已覆蓋 | — |
| SIT_UAT／環境表預設內容（D19） | 新檔案起始資料＝指定 Sheet；不含帳密 | S03 共 96 列、S04 左側 36 個環境表（CN 11、VN 11、OTHER 11、DCS、DCS PCSO、Lotto PCSO，各列數見徽章） | 已覆蓋；「載入／存為預設內容」按鈕未畫（同 ReleaseTRM 做法） | 實作時補 |
| 每個環境可編輯腳本文字（D22） | 勾選後可改成部分腳本、還原完整、空白不可存、ReleaseTRM 沒有的檔名警示、輸出與環境表同步 | S12 對話框、S04 Comment 欄「已修改」、S03 按鈕「✎ N 個已改」 | 已覆蓋 | — |
| QA ReleaseTRM／來源 Jira（D30） | 標題列移除 TRM；標題旁可存檔「來源 Jira」 | S02 `page-head`、`#jiraSrc`；截圖 `S02-qa-title-jira-src.png` | 已覆蓋 | — |
| DB／版號紅標（D28、D29） | DB 版號↔腳本不成對、F 空白標紅 | 示範列＋截圖 `S02-db-miss-*.png`、`S02-sit-latest-miss.png` | 已覆蓋 | — |
| 標題列檔名可編輯（D33） | 直接改存檔檔名；自動補 `.gedrel` | S01 `#fileName` input；截圖 `S01-filename-editable.png` | 已覆蓋 | — |
| UAT No. 手動輸入／標紅（D32） | 可手動輸入；SIT No. 有值且 UAT No. 空則標紅 | S03 `#suGrid [data-f=uatNo]`；截圖 `S03-uat-no-editable.png` | 已覆蓋 | — |
| 開啟模板資料夾（D31） | 載入模板清單每列「開啟資料夾」 | S02b 按鈕＋路徑；截圖 `S02b-template-list-open-folder.png` | 已覆蓋 | 正式版接 shell.openPath |
| 欄寬拖曳自訂（D27） | ReleaseTRM／SIT_UAT／環境表拖曳欄位右緣；雙擊還原；欄寬存檔 | S02／S03／S04 表頭右緣拖曳把手；已用 Edge 實測欄寬由 230→346、雙擊清除 | 已覆蓋 | — |
| 複製為 Jira 格式（D25） | 從 A1 起轉成 Jira Wiki 表格複製；表頭列用 `\|\|`；空格、`\|` 跳脫、換行 | S02 工具列「複製為 Jira 格式」，複製後 toast 顯示列數與字元數；已用瀏覽器剪貼簿驗證內容 | 已覆蓋；格式細節為假設 | 實作時以真實 Jira 貼回驗證 |
| 模板清單、儲存覆蓋或另存（D26） | 選擇模板載入、覆蓋或另存、設為預設模板、刪除 | S02b 模板清單、S02c 儲存對話框（覆蓋警示、同名錯誤） | 已覆蓋 | — |
| DB 類無腳本警示（D23） | 名稱帶 DB、本次上版、Script List 空白或 N/A → 警示，不阻擋 | S03 腳本欄「⚠ DB 類但無腳本」、頁面頂端警示；S05 輸出頁警示；範例：`DCS V2 - DB Patch` | 已覆蓋 | — |
| 此次需上版（D24） | 核取方塊、預設勾選、取消後不推送／不輸出／不計未推送警示 | S03 新欄「此次需上版」（放在狀態欄之後）；已移除上版日期欄 | 已覆蓋 | — |
| 設定／憑證（D10） | 帳號與 Token 輸入、保存本機、清除 | S06 | 已覆蓋 | — |

### 差異與處理

| ID | 說明 | 處理 |
| --- | --- | --- |
| PM-1 | 退版號手動覆寫（US-05）設計稿沒有畫 | 實作時在 SIT_UAT 的 H 欄加入可編輯狀態與「已覆寫」標記，並記錄原值；此屬既有需求，補在實作階段並以同一視覺語彙呈現，不影響整體版型 |
| PM-2 | 環境表沒有「刪除環境表」「改名」控制 | **已於設計稿補齊（D35）**：左側工具列「重新命名」「刪除」 |
| PM-3 | 輸出模板只畫了審批訊息 | 已加入面板／表頭／資料列／Weblogic 停啟列編輯與還原預設 |
| PM-4 | 匯入報告的「檢視 3 列」明細畫面沒畫 | 實作時以列表對話框呈現，每列提供「選擇指向的 SIT_UAT 列」下拉 |

以上 PM-1~PM-4 都是「同一版型的補充」，沒有牽涉新需求；若你要在設計階段就看到這些畫面，請告訴我，我會補進 HTML 後再請你確認。

## 4. 可讀性與對比

| 項目 | 結果 |
| --- | --- |
| 主要文字 `#0B1220` 對白底／實色表格 | 約 17:1 |
| 次要文字 `#3D4A5C` 對白底 | 約 8.4:1 |
| 弱化文字 `#6B7789` 對白底 | 約 4.7:1 |
| 實心主按鈕字 `#fff` 對 `#0058C7` | 約 6.5:1（不用過亮 `#0080FF` 當實心底） |
| CTA 綠字 `#15803D` 對淺綠底 `#DCFCE7` | 約 4.6:1 |
| 錯誤 `#B91C1C` 對 `#FEE2E2` | 約 5.5:1 |
| 狀態徽章（成功／警告／錯誤／資訊） | 皆為深色字配淺色底；同時有圖示與文字 |
| 輸出預覽 `#E8E8E8` 對 `#1F1F1F` | 約 13:1 |
| 焦點框 | 3px `#0058C7` 外框＋2px 白色內隔 |
| 減少動態 | `prefers-reduced-motion` 時關閉全部過場 |
| 降低透明度 | `prefers-reduced-transparency` 與不支援 backdrop-filter 時改實色白底 |

以上為依色值計算，尚未使用輔助工具逐像素量測；實作後 QA 會以實際渲染複核。

## 5. 截圖

v1.1（Glassmorphism，1440×900，Edge）：

| 畫面 | 檔案 |
| --- | --- |
| S01／S02 殼層 | `screenshots/v11-S01-S02-shell.png` |
| S02 ReleaseTRM（貼上範例後） | `screenshots/v11-S02-releasetrm.png` |
| S03 SIT_UAT | `screenshots/v11-S03-sit-uat.png`、`screenshots/v11-S03-sit-uat-this-release.png` |
| S09 推送確認 | `screenshots/v11-S09-push-confirm.png` |
| S04 環境表 | `screenshots/v11-S04-env-tables.png` |
| S05 輸出 | `screenshots/v11-S05-output.png` |
| S06 設定 | `screenshots/v11-S06-settings.png` |
| S08 儲存 | `screenshots/v11-S08-save.png` |
| S10 畫面流程 | `screenshots/v11-S10-flow.png` |
| S12 模板 | `screenshots/v11-S12-templates.png` |

以下為 v1.0 及更早的歷史截圖（HarmonyOS／Fluent），不再作為 v1.1 比對基線：

| 畫面 | 檔案 |
| --- | --- |
| S02 ReleaseTRM | `screenshots/S02-releasetrm.png` |
| S03 SIT_UAT | `screenshots/S03-sit-uat.png` |
| S09 推送確認（dry-run） | `screenshots/S09-push-confirm-dry-run.png` |
| S04 環境表／Comment 自動帶入腳本 | `screenshots/S04-env-tables.png`、`screenshots/S04-env-comment-from-script.png` |
| S05 輸出（一般／獨立 Weblogic／被阻擋） | `screenshots/S05-output-general.png`、`screenshots/S05-output-separate-weblogic.png`、`screenshots/S05-output-blocked-by-unpushed.png` |
| S06 設定 | `screenshots/S06-settings.png` |
| S07 匯入報告 | `screenshots/S07-import-report.png` |
| S02 預設模板／貼上取代整區 | `screenshots/S02-releasetrm-template.png`、`screenshots/S02-after-replace-paste.png` |
| S03 SIT_UAT 腳本環境欄 | `screenshots/S03-situat-script-envs.png` |
| S02 QA 標題／來源 Jira | `screenshots/S02-qa-title-jira-src.png` |
| S02 DB／F 紅標 | `screenshots/S02-db-miss-script.png`、`S02-db-miss-ver.png`、`S02-sit-latest-miss.png` |
| S01 檔名可編輯 | `screenshots/S01-filename-editable.png` |
| S03 再次推送配色 | screenshots/S03-republish-button.png |
| S03 UAT No. | `screenshots/S03-uat-no-editable.png` |
| S02b 開啟資料夾 | `screenshots/S02b-template-list-open-folder.png` |
| S02／S03／S04 欄寬拖曳 | `screenshots/S02-col-resize.png`、`screenshots/S03-col-resize-handles.png`、`screenshots/S04-col-resize-handles.png` |
| S02 複製為 Jira 格式 | `screenshots/S02-copy-jira-toast.png` |
| S02b 模板清單 | `screenshots/S02b-template-list.png` |
| S02c 儲存為模板（覆蓋／另存、同名錯誤） | `screenshots/S02c-template-save-overwrite.png`、`screenshots/S02c-template-save-new-error.png` |
| S03 DB 警示與「此次需上版」 | `screenshots/S03-situat-db-warning-incl.png`、`screenshots/S03-situat-incl-unchecked.png` |
| S05 DB 警示 | `screenshots/S05-output-db-warning.png` |
| S12 每個環境可編輯腳本文字 | `screenshots/S12-script-envs-dialog.png`、`screenshots/S12-script-envs-extra-name-hint.png`、`screenshots/S12-script-envs-empty-error.png` |
| S04 各環境的腳本文字 | `screenshots/S04-env-script-per-farm-text.png` |
| S04 每列「支援退版」勾選 | `screenshots/S04-env-rollback-support.png` |
| S12 腳本要上的環境（只列有對應機器的 Farm） | `screenshots/S12-script-envs-dialog.png` |
| S04 環境表 CRUD | screenshots/S04-env-crud.png |
| S04 未勾選 Farm 的腳本列 | `screenshots/S04-env-script-farm-badge.png` |
| S05 腳本未選環境警示 | `screenshots/S05-output-script-warning.png` |
| S10 畫面流程 | `screenshots/S10-flow.png` |
| S11 新增環境表（名稱驗證） | `screenshots/S11-env-name-valid-default.png`、`screenshots/S11-env-name-error.png` |

## 6. 使用者確認紀錄

| 項目 | 內容 |
| --- | --- |
| 確認狀態 | **已確認 v1.1** |
| 確認訊息／日期 | 使用者於 2026-12-01 以 `/team` 回覆「這個版本可以」 |
| 確認版本雜湊 | `DA4F833B8E0AC572` |
| 確認範圍 | 全部畫面與狀態（S01～S12）；功能與 v1.0 相同，僅視覺改為 Glassmorphism |

## 現行 S08 檔案流程：v1.7

2026-12-02：v1.6 已由使用者確認直接實作；v1.7 依後續「移除輸入框、改關鍵字下拉選單」指示直接替換開啟舊檔的控制項。未變更區域沿用 v1.1。v1.7 當時的 HTML SHA-256：`80491154707A3AE56D626520DF46501BDA437B81A435D1154112A648B41E4C3E`。

- Header 移除另存新檔；「儲存」含同寬名稱建議、固定副檔名與同名確認。
- 開啟舊檔只有一個可輸入關鍵字的下拉選單，選好後按「開啟檔案」。
- 設計圖：[關鍵字選單](screenshots/v17-S08-keyword-open.png)、[已選定](screenshots/v17-S08-keyword-selected.png)、[儲存同寬選單](screenshots/v16-S08-suggestions.png)。
- 真實產品與故障恢復見 [驗收紀錄](../qa/history-acceptance.md)。HTML 的示範清單／錯誤切換只供設計檢視，不帶入產品。
- 本次設計截圖只保留 v1.5／v1.6／v1.7；v1.2～v1.4 可用 `git show 1e5ba38:docs/ai-team/design/screenshots/<原檔名>` 還原。v1.1 以前的既有輸出未由本次建立，維持原位，另列盤點缺口。
