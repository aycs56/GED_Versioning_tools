# 設計交接（產品實作用）

| 項目 | 內容 |
| --- | --- |
| 需求／計畫 | `request-prompt.md` v0.3、`functional-requirements.md` v0.2、`user-stories.md` |
| HTML | `docs/ai-team/design/release-tool-design.html` v1.1，雜湊 `DA4F833B8E0AC572` |
| 確認 | 使用者 2026-12-01「這個版本可以」；範圍＝全部畫面 S01～S12 |
| 目標框架 | 本機 Node 服務＋瀏覽器 TypeScript／vanilla HTML；視覺對照確認稿，不另建主題 |
| 渲染證據 | `screenshots/v11-*.png`，1440×900，Edge |
| PM 覆蓋 | `README.md` §3，v1.1 passed |
| 產品路徑 | `app/index.html`（確認稿）、`app/assets/ged-mark.svg` |
| 表格元件 | vanilla `table.grid`＋contenteditable＋純文字貼上（T1 決議；排除 Handsontable） |
| 字體 | Segoe UI／PingFang TC／Microsoft JhengHei 14px／1.5；等寬 Cascadia Mono |
| 色票 | 見 `../ui-ux-spec.md`；實心主鈕 `#0058C7`、CTA `#15803D`、列高 32px、表頭 36px |
| 圖示 | SVG sprite（`#i-folder` 等）＋ GED 標誌 SVG |
| 文案 | 確認稿既有繁中；`speak-human-tw` 已於設計階段檢查 |
| 動效 | 0.12–0.18s；`prefers-reduced-motion`／`prefers-reduced-transparency` 後備 |
| 保真 | 殼層磨砂＋極光、表格不透明、焦點 3px `#0058C7`；允許 OS 字型微差，不允許列高／主色／防誤觸鈕面積偏離 |

畫面錨點、需求對照與狀態清單以確認稿 `data-screen`／`data-requirement` 與 `README.md` PM 表為準。

## v1.2｜D39 S08 檔案 Popup（2026-12-02）

- 狀態：**awaiting-user-confirmation**；產品 UI/API 尚未實作。
- HTML：`release-tool-design.html`，SHA-256 `257014842FCB33013877ADA5F248D702B9F1A065855126F28FE79F4E1E22FBCB`。
- 需求：US-09／functional-requirements.md D39（2026-12-02）；原 v1.1 核准僅沿用未變更區域。
- PM 覆核：本會話 PM 角色，2026-12-02，**passed**（設計覆蓋）；已實際檢視下列渲染與互動，尚非產品驗收。

| 需求／預期結果 | 畫面／物件 | 渲染證據（screenshots/） | 檢查結果 |
| --- | --- | --- | --- |
| 三種操作固定目錄 | S08-open/save/overwrite `.history-location` | v12-S08-open.png、v12-S08-save.png、v12-S08-overwrite.png | 已覆蓋；真實目錄邊界待後端測試 |
| 下拉選取後按開啟 | S08-open #historySelect/#historyOpen | v12-S08-selected.png | 選取不變更 Header，按鈕啟用 |
| 未存檔防遺失 | S08-discard | v12-S08-discard.png | 先確認；返回／取消保留目前檔名 |
| 副檔名位於輸入框右側 | S08-save #saveName/.history-name>span | v12-S08-save.png、v12-S08-save-1280.png | input 無副檔名，完整檔名貼上不重複附加，長名不碰 suffix |
| 同名覆蓋與返回修改 | S08-overwrite #historyBack/#historySave | v12-S08-overwrite.png | 顯示完整檔名，安全初始焦點，返回保留名稱，確認後更新已存狀態 |
| 空／載入／清單錯誤／無結果 | S08-open #historyStatus | v12-S08-empty/loading/error/no-results.png（四個檔） | 停用開啟，重新整理恢復 |
| 名稱無效／寫入失敗／檔案損毀 | S08-save/open #fileError | v12-S08-name-error.png、v12-S08-save-failure.png、v12-S08-open-failure.png | 持續可見錯誤，保留目前檔名 |
| 進出與回復路徑 | #historyReview/#historyFlow | v12-S08-flow.png | 節點可點，取消／Escape／錯誤恢復文字可見 |

- 互動驗證：Playwright Chromium，1440×900 與 1280×800、scale css；一次完整 run-code 28 項斷言通過，含取消、焦點循環、Escape 回觸發點與模擬讀寫結果。所有讀寫均是設計記憶體模擬，未寫入 .gedrel。
- Designer／Taste：主操作、層級、欄位及 suffix 位置、焦點與 SVG 邊界在實際圖像中可讀，未發現本範圍必改視覺問題。S08 共用調整計數 0/3（本次初版設計；未進行審後美化）。
- 尺寸／資產／文字及 keep/replace/exclude 契約見 ui-ux-spec.md D39。工程在相同 viewport 對照，欄位／modal 寬高與內距容許 1 CSS px 計算誤差；字型反鋸齒差異可接受，省略狀態或改變文字／流程不可接受。
- 限制：舊全頁其他未驗收功能不在本輪；真實磁碟、備份、競態／API、產品設計比對與實際保存後重開旅程待使用者確認後完成。提供預覽不代表這些完成。

## v1.3｜依使用者修正合併儲存（2026-12-02）

- 需求補充：使用者要求移除 Header「另存新檔」，行為併入「儲存」，並再次明確指定 Popup 標題改為「儲存」。
- Canonical HTML：release-tool-design.html；SHA-256 `E44039A9E5F75F29A6171F1B3E33389C8F63D7727B3A139ED8FB809734888429`。狀態 awaiting-user-confirmation，取代 v1.2 待確認稿。
- PM 重新覆核：passed。Header 已移除另存，唯一儲存 Popup 可修改名稱；新名稱建立、同名確認；開啟及其餘狀態沿用同版需求。不存在功能刪減。
- 30 項設計互動斷言通過，包含 Header 沒有「另存新檔」、Popup 名稱為「儲存」，以及 v1.2 原 28 項旅程；非真實產品磁碟驗收。
- 同版截圖：screenshots/v13-S01-header.png、v13-S08-open.png、v13-S08-save.png、v13-S08-overwrite.png，其他必要狀態使用同名 v13-S08-*。
- 文案／Taste 已重新檢查 Header、儲存、流程節點及狀態訊息；樣式未重設。S08 調整 ledger 1/3（使用者要求合併按鈕／標題，保守計入）。其餘視覺尺寸及 keep/replace/exclude 沿用前節。
- 色彩計算：主文 18.04:1，位置輔助文 6.61:1，其他輔助文 7.30:1，disabled 6.15:1，藍底白字 6.52:1、hover 8.18:1，取消紅底白字 6.47:1，棕底白字 7.55:1，錯誤 8.01:1，未存提示 7.79:1；欄位邊線對白底 4.02:1。均超過本範圍文字 4.5:1／邊界 3:1 門檻。

## v1.4｜儲存時即時偵測同名（2026-12-02，現行待確認版本）

- 使用者補充「儲存的檔案同偵測也要有」，依前後文解讀為同名偵測：輸入時顯示完整既有檔名及「儲存時會再確認是否覆蓋」；新名稱清除提示，大小寫差異視為同名。按儲存後仍先確認，不直接覆蓋。
- HTML SHA-256 `C9872B714ACE24A4E172ABD48D35283401186CFF2A6D4A0113F3ADD0BD94819A`。PM 覆核 passed；狀態 awaiting-user-confirmation。v1.2/v1.3 不再作為新實作基線。
- Playwright 33 項設計斷言通過（包含即時同名、改名清除、大小寫檢查）；最新證據為 screenshots/v14-S08-*，Header 為 v14-S01-header.png。僅設計模擬，真實磁碟驗收仍待 UI 接線。
- 已重看 v14 儲存渲染，標題「儲存」、副檔名外置、黃色同名提示、取消／儲存可見，文字與欄位無重疊。speak-human-tw 已覆核新提示。共用 ledger 2/3（使用者要求同名可見提示）。
- 工程契約補充：開啟儲存 Popup 後讀取目錄清單；輸入時即時比對名稱。清單讀取失敗顯示可重試狀態；真正寫入仍由伺服器重新檢查，預設不允許覆蓋，回傳 FILE_EXISTS 才進確認。

## v1.5｜檔名快速選單（2026-12-02，現行待確認版本）

- 使用者要求：儲存名稱輸入框下方列出 version history 的檔案選項，點選直接修改輸入框文字，仍可手動改名。同名提示及覆蓋確認保留。
- Canonical HTML SHA-256 `6F8B5895F80C1B5007F15BD0BA92A383BE38A8902600CFEF7C45E67BDF02E659`；PM 新需求覆核 passed。使用者尚未確認此可見版本，不得沿用 v1.4 為已確認。
- 對應 #saveName（autocomplete／combobox）、#historySuggestions（listbox，max-height 156px）、#suggestionStatus、#nameConflict；點選只填入 stem，不開檔、不儲存；可自行輸入新名稱，方向鍵／Enter 選取，Escape 收合選單，再按 Escape 關 Popup。
- 元件：Atlas autocomplete（https://huangchiyu.com/Vibe-UI-Atlas/components/autocomplete/，2026-12-02 已讀）→ 本機 catalog picker-range，保留自由輸入與零結果契約，不使用限制既有值的 combobox 語意。Web ARIA 仍以 combobox 呈現自動完成，aria-autocomplete=list。
- QA：37 項設計斷言通過（含滑鼠帶入、不立即保存、繼續改名、鍵盤帶入、原 33 項）。圖片 v15-S08-suggestions.png／v15-S08-save.png／v15-S08-overwrite.png 等；Designer 已查看完整選單、固定副檔名與同名提示，無重疊。speak-human-tw 已檢查新增提示，主色與可讀性沿用 v1.4。
- 此為使用者新增功能範圍，保守計入同位置 ledger 第 3/3 次；後續不進行自主美化。必要功能修正／使用者新要求以其授權及實際問題處理，不能用新 ID 重置美化次數。
- 工程沿用前節尺寸、圖示、焦點及 keep/replace/exclude；候選檔名必須來自真實目錄 API，所有示範資料與狀態工具排除。

## v1.6｜已確認，直接實作（2026-12-02）

- 使用者確認：「快速選單寬度與輸入框同寬，可以直接實作」。本指示授權精確寬度修正及產品實作，不再重複詢問。
- HTML SHA-256 `4B502ACA699E578EAEAAE4D522A034602438EB723C0284BDCA2F13614329C614`；status **confirmed**。同一 CSS Grid 第一欄容納 input 與 listbox，suffix 位於第二欄，確保同寬／同左緣。
- PM 覆核 passed；本次只改指定寬度，v1.5 37 項互動證據適用未改行為。Playwright 已量測寬度／左緣相等並留圖 screenshots/v16-S08-suggestions.png；此為使用者明確要求的修正，不進行額外自主美化。
- Canonical 實作目標：app/index.html；API src/server/index.ts 接 versionHistory.ts；不帶入任何 historyDemo 或設計工具。下個階段執行實際新增→重開→更新／另名→同名取消／覆蓋與失敗恢復。

## v1.7｜關鍵字下拉選單，依使用者指示直接替換

- 指示：「開啟舊檔畫面，輸入框移除，下拉選單改為關鍵字下拉選單用這個取代即可」。承接已授權的直接實作，不重開風格或例行核准。
- PM 覆核：保留單一選檔、關鍵字篩選、明確開啟、未儲存內容保護及空／載入／錯誤／無結果；移除獨立 #historySearch。設計 6 項互動檢查通過，實際查看 v17-S08-keyword-open.png。
- Canonical hash `80491154707A3AE56D626520DF46501BDA437B81A435D1154112A648B41E4C3E`；S08-open #historySelect 為 editable combobox，#historyOptions 為 listbox，#historyToggle 使用 SVG #i-history-chevron。沿用既有搜尋型 combobox 元件契約與色票，不新增視覺方向。
- 選單寬 542 CSS px、輸入高 44px、選項至少 44px、最大清單高 156px；關鍵字大小寫不拘，修改選定值即取消選取，必須再選檔才啟用開啟。方向鍵／Enter 選取，Escape 先收合、再關視窗。
- 文案已以 speak-human-tw 檢查；同位置 Taste ledger 維持 3/3，本次是使用者明確新增指示，沒有自主美化。disabled 主鈕排除 hover 覆寫，保留可讀對比。
- Designer 使用 impeccable 檢查產品對照、控制項與列表對齊、主次操作、SVG、焦點及錯誤回復。必改清單及回驗見 qa/history-acceptance.md；不以設計模擬取代真實磁碟驗收。
- v1.2～v1.4 以上歷史段落中的截圖名稱屬已退休版本，復原來源為本地 Git `1e5ba38:docs/ai-team/design/screenshots/<檔名>`，不再指向現行檔案。
