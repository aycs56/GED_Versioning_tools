# 功能追溯矩陣

2026-12-30 新增 OpenVPN 受限入口。原有 UAT、Jira 連線、試算表匯入及主機設定仍限本機使用。

| 產品面 | User Story／需求 | 實作位置 | 驗證狀態 |
| --- | --- | --- | --- |
| ⑦ 待查閃爍、逐單複製補填訊息與逐列複製重跑請求 | US-07-PROD／FR-PROD | `app/index.html#tab-prod`、`#prodResults`、`src/domain/jiraImport.ts` | [正式頁面](qa/screenshots/trm-prod-v320-product.png)、[瀏覽器測試](../../tests/browser/jira-prod-builds-journey.cjs)核對張數、減少動態效果、連結與逐列文字。[解析測試](../../tests/domain/prodBuilds.test.ts)核對區段和無標題表格。 |
| 輸出 ⑦ 檢查、單號分組、回 Jira 補填與重查 | US-07-PROD／FR-PROD | `app/index.html#trm-prod`、`#prodResults` | [瀏覽器測試](../../tests/browser/jira-prod-builds-journey.cjs)涵蓋模擬建單、同單多列、去重、部分失敗、重查、換檔及權限。[正式頁面](qa/screenshots/trm-prod-v319-product.png)使用測試資料。 |
| 讀取已建立 TRM 的最新描述，檢查 PROD BUILD # 及 skip | US-07-PROD／FR-PROD | `/api/jira/deployment/prod-builds`、`src/domain/jiraImport.ts`、`src/server/jiraDeployment.ts` | [解析](../../tests/domain/prodBuilds.test.ts)、[兩種輸出](../../tests/domain/output.test.ts)、[單號與狀態錯誤](../../tests/server/jiraDeployment.test.ts)、[補填後重新查詢](../../tests/server/jiraRoute.test.ts)和[限制分享](../../tests/server/openvpn.test.ts)通過。 |
| 目錄型 Job、別稱、設定測試、G／H、K、手填與當前版號 | US-04-RGS／FR-RGS | `app/index.html`、`src/domain/uatJobs.ts`、`src/domain/gaps.ts`、`/api/last-build` | [Chrome](../../tests/browser/folder-uat-journey.cjs) 與 [API 測試](../../tests/server/uatSettingsRoute.test.ts)通過。含一般 Job 回歸、空白別稱、無前一筆和失敗保留舊值。 |
| 單列和批次推送、存檔及輸出 | US-04-RGS／FR-RGS | `/api/push`、`src/server/jenkins.ts`、`src/domain/output.ts` | [模擬 Jenkins](../../tests/server/folderUat.test.ts) 驗證排隊、成功後才送第二段、錯誤與逾時。[工作檔重讀及輸出](../../tests/domain/output.test.ts)保留 12;3 和退版號 9。未推送真實版本。 |
| 啟動時印出 OpenVPN 分享網址、密碼、監聽範圍與帳號隔離 | US-13／FR-VPN | `啟動.bat`、`啟動-OpenVPN.bat`、`package.json`、`src/server/openvpn.ts`、`src/server/index.ts` | [來源、登入及 API 測試](../../tests/server/openvpn.test.ts)通過。無參數實測印出可登入的 VPN 網址，`--local` 只開本機。第二台電腦待測。 |
| 共用開檔、儲存、模板與輸出 | US-13、US-09、US-07／FR-VPN | `app/index.html`、受限 session、history、open、save、templates 及 templates/load | [Chrome 旅程](../../tests/browser/openvpn-journey.cjs)驗證兩端共用、覆蓋備份、草稿、模板及複製文字。剪貼簿寫入由測試攔截。 |
| 三表插列、引導新增、機器總表 | US-M1～M3 | `app/index.html` 的 rowInsert、machineWizard、renderMachines，`src/domain/output.ts` | [機器維護 v3.4 驗收](qa/machine-maintenance.md)包含 Upload 為 X 時的退版限制及 [Chrome 操作測試](../../tests/browser/machine-journey.cjs)。 |
| 使用者流程圖與輸出頁籤編號 | US-12 | `app/index.html#flow`、`#outTabs` | [操作驗收](../../tests/browser/user-flow-journey.cjs)涵蓋 15 個入口、七個輸出頁籤、鍵盤切換及對齊。 |
| QA 測試通知與工單提醒 | US-07、US-08 | `#otab-qa`、`.trm-qa-reminder` | [瀏覽器驗收](../../tests/browser/qa-notices-journey.cjs)核對訊息原文、編輯及逐則複製，以及工單標題下的提醒條件、位置與顏色。 |
| 生產上板通知訊息模板(TG) | US-08 | `#otab-tg`、`renderTgNotices` | [逐則複製](../../tests/browser/approval-message-journey.cjs)核對多單標籤順序與實際文字，[建單旅程](../../tests/browser/jira-trm-journey.cjs)涵蓋建單回傳及從模板載入草稿。 |
| 建單前檢查來源及模板草稿 | US-07-TRM、US-09 | `src/server/jiraDeployment.ts`、`src/server/templates.ts`、`trmComposer` | [來源狀態](../../tests/server/jiraDeployment.test.ts)、[模板存取](../../tests/server/templates.test.ts)、[建單、更新與重複載入](../../tests/browser/jira-trm-journey.cjs)。 |
| QA ReleaseTRM 貼上／F 欄 | US-01、US-02、D8、D9、D18、D25、D28、D29、D34 | `app/index.html`、`src/domain/releaseTrm.ts`、`jiraWiki.ts` | 已接。`302.0` 取 `302`。vanilla 表格，無 Handsontable。 |
| SIT_UAT、缺漏、推送對話框 | US-03、US-04、US-05、D17、D20–D24、D32、D40、D41 | `app/index.html`、`src/domain/gaps.ts`、`src/server/jenkins.ts` | 已接。確認後真實 POST；401 不寫 UAT No.。 |
| 環境表 | US-06、D16、D20、D35 | `app/index.html`、`src/domain/envName.ts` | 已接（設計稿行為）。 |
| 輸出預覽／複製 | US-07、US-08、D17、D22、D36、U12 | `app/index.html`、`src/domain/output.ts` | 已接。面板／表頭／Weblogic 列格式可編輯並可還原預設。尚未用黃金樣本逐字比對。 |
| Jira TRM建立 | US-07-TRM | `app/index.html#jira-trm`、`src/server/jiraDeployment.ts`、`src/domain/schema.ts` | 模擬 Jira 驗證分單、共用連結、逐單更新與重試。兩份 Farm 排序依使用者分別在預覽和工單內的操作決定。[瀏覽器驗證](../../tests/browser/jira-trm-journey.cjs) |
| 共用後綴、Farm 分配與已建單編輯 | US-07-TRM | `#trmTitleSuffix`、`#trmPalette`、`updateDeployment` | 4173 畫面與[確認稿](design/screenshots/jira-trm-allocation.png)一致。已驗證台北跨日預填、整欄開日曆、必填攔截、舊檔、自訂／自動標題及原單號更新。[工單旅程](../../tests/browser/jira-trm-journey.cjs)、[Jira 欄位驗證](../../tests/server/jiraDeployment.test.ts) |
| 存檔／開檔／.bak | US-09、FR-7、D27、D33 | `src/server/files.ts`、`schema.ts`、`app/index.html` | 固定 version history；統一儲存、檔名建議、即時同名／覆蓋確認、關鍵字下拉開啟。實際旅程見 qa/history-acceptance.md。 |
| 憑證與本機服務 | US-04、D10、L1 | `src/server/credentials.ts`、`index.ts`、`security.ts` | 已接。僅 127.0.0.1；CSRF。 |
| UAT 網址設定與引導 | US-04、S03／S06 | `app/index.html`、`src/server/index.ts`、`src/server/settings.ts` | 設定查詢成功後保存；K 欄、退版號、版本差距、推送共用設定。未設定時可從提示直接前往設定。 |
| DEV／SIT 網址、各環境設定與工作區保存 | US-01、US-06、US-09、D25、D26、D39 | `app/index.html`、`src/server/settings.ts`、`src/server/templates.ts`、`src/domain/schema.ts` | 分別處理 Jira 連結、環境分頁本機設定、模板與上版檔還原。瀏覽器核對兩個儲存入口及原模板預設值。 |
| 一次性匯入 | US-11、FR-9、D19 | `src/domain/sheetImport.ts`、`src/server/xlsxImport.ts`、`POST /api/import`、`app/index.html` | 已接。可選本機 xlsx 或下載官方表；帳密略過；匯入報告後才套用。 |
| Lark | US-10、D12 | 設定頁標示延後 | **不做**（D12）。 |
| 真實 Jenkins | U3b、US-04 | `src/server/jenkins.ts` `triggerUat(simulate: live)`、`POST /api/push` | 已接。帳號＋API Token；crumb 可取則帶上；`N/A` 不傳 LIST_FILE。緊急關閉 `GED_JENKINS_LIVE=0`。 |
| 模板整包 | D26、D31、D39 | `app/index.html`、`src/server/templates.ts`、`POST /api/templates` | 模板庫寫入 `%APPDATA%\GED_Versioning_tools\templates\`；上次開啟一併記住；開啟資料夾限該目錄。 |

未對應到規劃文件的新功能：無。未實作且已排除或延後者已列於上表，不視為本版交付缺口以外的隱藏功能。

## US-09／D39 檔案流程驗收（2026-12-02）

實作：`app/index.html`、`src/server/index.ts`、`versionHistory.ts`、`files.ts`。設計：v1.6 確認＋v1.7 使用者指定的關鍵字下拉選單。驗證：`tests/server/versionHistory.test.ts`、`historyWrites.test.ts`，以及 `tests/browser/history-journey.js`、`history-recovery.js` 的真實產品旅程。完整限制、狀態與證據見 [驗收紀錄](qa/history-acceptance.md)。

### US-01 · SIT 最新建置比對與設定（2026-12-16）

S06 的分環境帳號、讀取測試、S02 的共用網址及 E／F 欄狀態，詳見[條件式功能需求](functional-requirements.md)與[確認稿](design/design-handoff.md)。[連線測試](../../tests/server/uatSettingsRoute.test.ts)涵蓋儲存、清除、Token 加密及 SIT 身分的唯讀查詢。[瀏覽器旅程](../../tests/browser/rt-sit-builds-journey.cjs)涵蓋同版、差異、讀取失敗、空欄、跨表格回應與帶提醒繼續操作。[帳號卡片](qa/screenshots/rt-sit-settings.png)、[正式表格](qa/screenshots/rt-sit-review.png)
2026-12-16 驗收通過 203 項 Vitest、TypeScript 型別檢查及 5 條 Chrome 旅程（SIT 比對、工作區設定、缺對應列、Jira 同步、UAT 設定）。使用者確認已儲存後，重啟本專案的 4173 服務。以該網址實測設定區可用、兩頁 SIT 網址一致及 B2 有值時 E2 的紅色提示。Jenkins 回應採測試資料。
