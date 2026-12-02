# Jira 複製與 Google Sheet 網址匯入驗收

2026-12-02，`D:\GED_Versioning_tools`／`main`，基線 `d517c54`。使用者連續指定 Job 連結、網址匯入、模板按鈕更名、去掉來源 Jira 首列及區段表頭。

## 交付行為

- Jira 複製直接從表格內容開始，不輸出來源 Jira；來源欄位仍可保存。A、D 一般 Job 使用 `[名稱|DEV Jenkins 基底＋編碼名稱]`；表頭、空值及區段不轉連結。
- B/F_DCS、B_CN/SEA、B_VN、F_CN/SEA/VN/PH、B/F_ICS/CBS/Mini、Jenkins02 IM、Else，以及未來的區段列使用 `||標題|| || || || ||`；A 有文字、B～F 全空白時判為區段（空白字元也算空白，F 由 E 計算），不維護名稱清單。任一資料欄有值（含 0）仍為一般列；整列空白不變表頭。
- 主機遮罩轉換新增至被忽略的專案／AppData 種子；未更動憑證。現行 session 唯讀確認映射存在，輸出只記錄布林值。
- 匯入選單含本機 xlsx、從模板表下載、從 Google Sheet 網址匯入。網址視窗自動聚焦，支援貼上／Enter、無效值提醒、失敗保留與重試。讀取後先顯示報告，確認套用才取代資料。
- 後端只接受 HTTPS docs.google.com 的文件網址，移除 gid／分享參數並下載整份 xlsx；固定模板也沿用同一下載器。保留既有略過帳密規則。

## 驗證

- `npm.cmd test`：22 檔、124 項通過；`npm.cmd run typecheck`：exit 0。
- 連結與區段單元測試先證明舊結果失敗，再修正通過；來源列移除以實際瀏覽器剪貼簿字串先失敗、修正後通過。
- `tests/server/googleSheetImportRoute.test.ts` 啟動隨機 loopback 埠，走真正 session／CSRF／import route，使用記憶體 xlsx：網址及既有模板回傳正確報告，空值／錯誤網址不下載也不啟動選檔，403 回傳可理解訊息。設定／種子／憑證介面均替身，無外部請求。
- Edge 158.0.4370.45，`tests/browser/jira-google-import-journey.cjs`：產品／canonical 在 1920×1080 與 1440×900 驗證選單文案、無溢出；比較完整 Jira payload，涵蓋中文、空白、括號、管線、換行及空值。
- 操作涵蓋 URL 聚焦、空白與偽網域阻擋、貼上、Enter、403 保留及重試、報告取消不套用、確認後套用、模板／xlsx 回歸及舊服務提示。5 次匯入請求均為記憶體回應；未讀寫使用者 OS 剪貼簿，也未觸發 Jenkins。
- 新增 route 測試初版在型別檢查發現 Response 所需 ArrayBuffer 型別不符；明確標示測試 workbook 的 Uint8Array<ArrayBuffer> 後通過。
- 檢視產品／canonical 配對渲染，沿用既有玻璃對話框、藍／綠動作、紅色取消與錯誤區，文字完整、焦點清楚，無範圍內待修視覺項目。設計稿匯入報告仍為示範資料。

## 證據與限制

- 畫面：[產品選單](screenshots/google-import-menu-product.png)、[設計選單](screenshots/google-import-menu-design.png)、[產品網址](screenshots/google-import-url-product.png)、[設計網址](screenshots/google-import-url-design.png)、[下載失敗](screenshots/google-import-error-product.png)。
- 未連線真實 Google 或驗證特定文件的分享權限；需登入的 Sheet 提示改用本機 xlsx。未在真實 Jira 編輯器驗證渲染，已比對要求的 Wiki 字串。
- 現行 4173 session 檢查為 `googleSheetUrlImport=false`／DEV 映射存在。本次新增後端待手動關閉舊服務、重新執行「啟動.bat」並整理頁面；既有工具政策曾拒絕自動重啟，未重試或繞過。前端能力檢查避免誤開舊選檔視窗。
- 本機提交，未推送遠端；舊證據保留，新證據登錄 artifacts.json。
