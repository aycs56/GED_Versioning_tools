# Team Run — GED 上版工具

- 版本：v0.1（2026-11-18）｜模式：`plan`｜深度：`deep`
- 專案分類：`web`（本機網頁）＋`automation`（觸發 Jenkins，外部寫入）＋`data`（一次性匯入）
- 風險：`high`（外部寫入 UAT Jenkins、憑證處理、第三方雲端、單檔資料遺失）
- 變更面：瀏覽器 UI、本機服務 API、檔案儲存、Jenkins、Lark、匯入
- 依據文件：`request-prompt.md` v0.2、`ceo-strategy-risk-report.md` v1.0、`functional-requirements.md` v0.1、`user-stories.md` v0.1、`工作規範.md`

## 1. CEO 報告引用與決策影響

| 報告發現（v1.0） | 對規劃的影響 |
| --- | --- |
| P1 選路徑存檔只有 Chromium 支援 | 規範 Chrome／Edge；FR-1、FR-7 的降級行為；US-09 驗收含非 Chromium 下載退路 |
| P2 選到既有檔會先被清空 | FR-7：先序列化驗證再寫入、保留 `.bak`；US-09 |
| P3／P4 CORS 與 Jenkins 參數未知 | 採本機服務代為呼叫；US-04 預設 dry-run；真實觸發需 `工作規範.md` 已確認項目＋使用者授權 |
| P5／L2 Lark 需自建應用與資安許可 | US-10 為可關閉功能，排在最後，且在 O2 解決前只做模擬；App Secret 僅環境變數 |
| P6 表格元件授權 | 排除 Handsontable；以 spike（T1）在 Jspreadsheet CE、Tabulator、Univer 中擇一 |
| L1 明文帳密 | 匯入不讀憑證、存檔不含憑證；建議輪替密碼 |
| P8 單檔 schema 升級 | schema 版本＋遷移＋舊檔測試納入 DoD |

## 2. 方案比較（風險規避優先，再比後期維護成本）

共同期間：3 年；規模：1~3 位使用者、約 36 個環境／980 列、每週數次上版；估算為相對值（1=低、5=高），尚未用實測驗證。

| 方案 | 需求涵蓋與限制 | 規避／殘留風險 | 後期維護成本（3 年） | 結論 |
| --- | --- | --- | --- | --- |
| **A. 本機服務(Node)＋瀏覽器畫面(TypeScript)** | 涵蓋全部需求；選路徑需 Chrome／Edge；Jenkins 與 Lark 由本機服務處理 | 規避 CORS 與 Secret 外洩；殘留：瀏覽器支援差異、需自行啟動服務 | **2**：單一語言、相依少（Node 內建 `fetch`/`FormData`/`Blob`，不必引入 HTTP 框架）；升級＝更新 Node 與少數套件 | **採用**（亦為使用者決策 D1） |
| B. 純靜態網頁（無後端） | 無法穩定呼叫 Jenkins（CORS）、App Secret 無處安放 | 不能規避 P3、P5 | 1（但功能不達） | 不採用：不滿足 R2.5、R5.5 |
| C. Electron 桌面 App | 涵蓋全部需求；不受 CORS 限制 | 殘留：封裝、簽章、自動更新與 Chromium 版本追蹤 | 4：多一層封裝與安全更新負擔 | 不採用（使用者選擇本機網頁） |
| D. Python 後端＋網頁前端 | 涵蓋 | 需要兩種語言與兩套相依管理 | 3 | 不採用：維護人力技能分散 |
| E. 繼續使用 Google Sheet 並補 Apps Script | 不能選本機路徑、公式脆弱、需明文憑證 | 不能規避 L1 | 4 | 不採用：正是本次要取代的對象 |

**選定**：A。保留需求：全部 R1~R5、D1~D3。拒絕理由已逐項記錄。

**前端元件候選（待 spike T1 定案）**

| 候選 | 授權 | 剪貼簿貼上 | 備註 |
| --- | --- | --- | --- |
| Jspreadsheet CE | MIT | 支援 Excel 複製貼上 | 輕量；需驗證多列多欄與儲存格換行 |
| Tabulator | MIT | 需驗證 | 資料表型，Excel 式選取需驗證 |
| Univer（開源核心） | Apache-2.0 | 支援 | 功能最完整但最重；注意商用外掛不在開源範圍 |
| Handsontable | 專有 | — | **排除**：商業用途須購買 |
| AG Grid Community | MIT | 剪貼簿為 Enterprise 功能（待再核對） | **預設排除** |

## 3. Definition of Ready（DoR）

| 項目 | 狀態 |
| --- | --- |
| 目標、受影響範圍 | 已知（request-prompt v0.2） |
| 需求整合提示已確認 | 已確認 v0.1；v0.2 新增項待 U3／U8 |
| CEO 報告 | `usable`（v1.0） |
| User Story／條件式需求 | 已撰寫（本輪） |
| 設計基線 | **尚無**：需先做 UI/UX Top 5 風格選擇、HTML 設計、使用者確認 → 工程尚不得開始 UI 實作 |
| 真實黃金樣本 | **尚無**：參考檔為空白範本，需使用者提供 2~3 份真實 TRM 貼上內容與當次 Copy Page 輸出 |
| Jenkins 參數 | **尚無**（U3） |
| Lark 應用資料 | **尚無**（U8） |

**結論**：可開始與 UI 無關的工作（資料模型、純函式、匯入、存檔、模擬伺服器）；UI 實作與真實 Jenkins／Lark 需等待上述閘門。

## 4. 角色與 Skill 路徑（Team Route）

- **角色**：PM（總監）、CEO（報告）、UI/UX Designer、Lead Developer、Frontend、Backend、QA/Security、Release Engineer（本機啟動與封裝）、Technical Writer（操作手冊）。
- **Skill**：`project-work-governance`、`pm-expert`、`requirements-format`、`ui-ux-designer`（Top 5 風格）、`html-mockup-sketcher`（HTML 設計）、`ui-component-demo`（Excel 式表格行為對照）、`playwright`（使用者旅程）、`security-best-practices`（憑證與本機服務）、`test-driven-development`。
- **略過**：無 Video Animator；無 Steam；`figma` 系列（無 Figma 來源）。

## 5. 工作分解（WBS）

| # | 工作 | 負責 | 依賴 | 驗證 | 閘門／備註 |
| --- | --- | --- | --- | --- | --- |
| W0 | UI/UX：Top 5 風格推薦，等待使用者選擇 | UI/UX | 規劃文件 | 使用者選定 | **下一步（需使用者）** |
| W1 | Spike T1：貼上 Jira 表格到候選表格元件（以真實樣本）並選型 | Frontend | 真實樣本 | 貼上 143 列、多行儲存格、保留區段列 | 結果決定元件 |
| W2 | Spike T2：Jenkins dry-run 與模擬伺服器；取得 `api/json` 讀取最新建置號 | Backend | U3 | 模擬伺服器契約測試 | 真實觸發另需授權 |
| W3 | Spike T3：Lark OAuth 與 `upload_all` 模擬 | Backend | U8 | 模擬伺服器契約測試 | 真實上傳另需授權 |
| W4 | 資料模型與存檔 schema（v1）、遷移框架、`.gedrel` 讀寫、`.bak` | Lead Dev | FR-7 | 單元測試＋往返測試＋壞檔測試 | 無 UI 依賴 |
| W5 | 純函式：F 欄解析、SIT 版號帶出、別稱衝突、輸出引擎與模板 | Lead Dev | FR-2、3、6 | 黃金樣本比對 | 需要真實樣本 |
| W6 | 匯入器（xlsx，只讀，不含憑證）＋匯入報告 | Backend | FR-9 | 以參考檔比對：36 環境、約 980 列、96 對應 | 參考檔不入庫（已 ignore） |
| W7 | HTML 設計（含全部畫面、狀態、流程路徑圖） | UI/UX | W0 | 使用者確認＋PM 通過 | **UI 實作閘門** |
| W8 | UI 實作：五個分頁、存檔列、輸出頁、設定頁 | Frontend | W1、W4、W5、W7 | 元件測試＋畫面比對 | |
| W9 | UAT 推送（dry-run → 真實） | Backend＋Frontend | W2、U3、`工作規範.md` 已確認項目 | 契約測試、重複觸發保護、紀錄 | 真實觸發需使用者明確授權 |
| W10 | Lark 保存 | Backend＋Frontend | W3、U8 | 契約測試、失敗不影響本機存檔 | 可關閉 |
| W11 | 啟動與封裝（`啟動.bat`、`npm start`）、操作手冊 | Release／Writer | W8 | 乾淨機器 smoke test | |
| W12 | QA：資安審查、使用者旅程驗收、設計對照 | QA | 全部 | 見 §6 | 最終驗收 |

## 6. 最終驗收旅程（草案，QA 規劃用）

1. **完整上版旅程**：新建檔 → 貼上真實 TRM → 檢查 F 欄 → SIT_UAT 勾選本次機器 → dry-run 推送其中 2 台 → 新增 1 台後再推 → 輸出預覽 → 複製 → 貼進 Jira 沙盒比對 → 另存到自選路徑。
2. **維護旅程**：新增 `CN Farm8`（含複製既有環境）、新增機器列、修改別稱、確認輸出變化；嘗試建立 `ABC Farm1`（應被拒絕）。
3. **開檔旅程**：關閉瀏覽器 → 開啟舊檔 → 覆蓋存檔 → 檢查 `.bak`；開啟舊版 schema 檔；開啟損毀檔。
4. **匯入旅程**：匯入參考檔 → 檢視匯入報告（重複別稱處理）→ 確認統計 → 檢查無憑證進入檔案。
5. **Lark 旅程**（模擬）：啟用 → 授權 → 上傳 → 失敗（授權逾期）→ 本機存檔不受影響。
6. **安全旅程**：搜尋存檔、日誌、`.bak`，確認無 Token／密碼；以非本機位址連線應被拒絕。

## 7. Definition of Done（DoD）

- 每個功能對應至少一則 User Story 與條件式需求（追溯矩陣由 QA 產出）。
- 黃金樣本：至少 3 份真實 TRM 的輸出與現行 Sheet **逐字一致**（含空白與換行規則）。
- 所有計算欄位為純函式並有單元測試；存檔往返無差異；舊 schema 可載入。
- 憑證掃描：存檔、日誌、`.bak`、匯入報告皆無憑證。
- 真實 Jenkins／Lark 動作僅在 `工作規範.md` 已確認項目＋使用者明確授權後執行。
- 設計：HTML 設計由使用者確認；產品畫面與確認版本比對無未解差異；文字對比符合標準。
- 文件：README／操作手冊與實作相符，無未完成功能的承諾。
- 每個完成階段已建立本地 Git commit。

## 8. 待決項（需使用者）

| ID | 需要什麼 | 影響 |
| --- | --- | --- |
| U3 | 任一 UAT job 的「Build with Parameters」參數名稱截圖（SIT 版號、腳本欄位），以及是否使用「帳號＋API Token」驗證 | 真實 UAT 推送 |
| U4／U10 | 2~3 份真實案例：貼進 `ReleaseTRM` 的 Jira 內容，及該次 `Copy Page` 產出的文字（可遮罩機器名） | 輸出黃金樣本與模板 |
| U5 | 退版號：採「觸發前實際最新建置號」或維持 `UAT 號 −1` | 退版資料正確性 |
| U8 | Lark 自建應用、資安許可、同名檔案處理 | Lark 保存 |
| U9 | 別稱重複（`DOS`、`NMS`、`DCS V2 - DB Patch`）與 SIT job 重複（`TCG Admin TAC 3.0 UI`×3、`TCG SIT - 00 DB PATCH ACS`×2）的正確關係：同別稱的多列是否「都要上」？ | 匯入規則、版號衝突判斷 |
| UI | UI/UX 風格 Top 5 選擇 | UI 設計 |

## 9. 紀錄

| 日期 | 內容 |
| --- | --- |
| 2026-11-18 | 建立；方案 A 採用；等待 U3／U4／U5／U8／U9 與風格選擇。 |
