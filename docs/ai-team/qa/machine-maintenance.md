# 機器維護與 Windows 啟動驗收

## v3.5 從 QA 缺漏提示新增機器

2026-12-22，依使用者確認的 [v3.5 設計](../design/design-handoff.md)（014cf1f）驗收。Chrome 159 直接載入正式頁面 `app/index.html`，攔截所有 API，未操作真實 Jenkins、Jira 或上版檔。

- [黃色提示](screenshots/machine-v35-warning-product.png)中每筆缺漏各有定位及新增按鈕。[核對 SIT_UAT](screenshots/machine-v35-wizard-product.png)顯示來源列、DEV job、SIT job 及腳本。按「取消」回到原按鈕，原 QA、SIT_UAT 和環境表列數不變。
- [缺漏列測試](../../../tests/browser/release-trm-missing-rows-journey.cjs)以同名的第 42、62 列驗證鍵盤、滑鼠、腳本、必填、切換草稿與完成。完成後 QA 內容相同，新增一筆 SIT_UAT 和一筆指定環境的機器，返回時標亮第 62 列。對應判斷仍依 SIT job 名稱，同名的兩個提示一起消失。
- 修改來源 SIT job 或在 SIT_UAT 批次補上對應後，舊草稿無法寫入。清除 SIT 版號時，該列的兩個按鈕一起移除。
- 1440 × 960 和 1280 × 800、DPR 1，兩版的提示、定位、綠色按鈕、圖示及第二步表單量測差異均為 0 CSS px。900 px 寬視窗下，長名稱換行，按鈕與鍵盤焦點仍在提示範圍內。測試未設定真實 SIT 查詢，提示下方的版號比對結果與示範資料不同。
- 共 5 組 Chrome 操作測試通過，涵蓋缺漏列、機器維護、SIT 版號、使用者流程圖與 UAT 設定。`npm.cmd test` 共 204 項通過，`npm.cmd run typecheck` 通過。

## v3.4 機器維護與 Windows 啟動

2026-12-21 在本機 main 驗收。起點為 4090416，使用者確認的[設計稿](../design/design-handoff.md)為 3945534。72e1168 修正 Windows 啟動，16ce0c3 整合正式畫面並依使用者補充修正 Upload。先前 df189bc 對匯入規則的變更已撤回。總表直接彙整目前工作區的資料，未匯入 TabSetting。

## 操作結果

| 需求 | 正式頁面 | 驗收結果 |
| --- | --- | --- |
| M1 決定插入位置 | [列選單](screenshots/machine-insert-product.png) | 三表右鍵與選列後按原按鈕都能決定方向。測過取消、鍵盤、置頂、未選列附加及篩選。SIT_UAT 前後各插一列，逐筆對照所有原機器，仍對應原 UAT job。 |
| M2 選擇現有區段 | [QA ReleaseTRM](screenshots/machine-qa-product.png) | 新 job 插在下一個區段標題之前，無區段則附加。沒有腳本寫 N/A。有腳本時清單能帶到下一步。 |
| M3 核對資料 | [SIT_UAT](screenshots/machine-sit-product.png) | C 預帶 QA 的 A，可改別稱。B、F 保留。既有 SIT 可新增其他 UAT，重複組合會提示。若所沿用的 QA 內容已變更，先返回核對。 |
| M4 逐台填寫 | [環境表](screenshots/machine-v34-env-product.png) · [輸出群組](screenshots/machine-v34-change-product.png) · [完成](screenshots/machine-done-product.png) | CN Farm1 新增兩台，一台改為 IMS.Farm1，另一台沿用 LottoCN.Farm1。CN B2B 新增一台，使用 LottoCN.B2B。另 34 表不變。篩選、返回、清除此列及取消均已測試。 |
| M5 總表 | [環境對照](screenshots/machine-matrix-product.png) · [機器明細](screenshots/machine-v34-detail-product.png) | 36 張表由 1,001 筆增至 1,004 筆。可展開、搜尋、篩選、定位三種來源列，修改機器名稱後總表同步。另存模板及重開上版檔後保留資料。 |

## Upload 與退版

- X 代表不可事先上傳且不能退版。引導會勾選並鎖定「不支援退版」，環境表不能勾選「支援退版」，明細與輸出退版欄為 X。留白表示可事先上傳，仍遵守 DB 和手動退版限制。
- 使用同一個非 DB job 的兩台機器比對。模擬舊檔中 Upload 為 X 但未設退版限制，第一台輸出 X，另一台仍帶入 48。清除 X 不會移除已手動設定的限制。
- [匯入測試](../../../tests/domain/sheetImport.test.ts)和[輸出測試](../../../tests/domain/output.test.ts)包含非 DB、獨立退版標記、一般及獨立輸出。

## 驗證範圍

- Node 24.19.0，`npm.cmd test` 共 30 個檔案、204 項通過。`npm.cmd run typecheck` 與 `git diff --check` 通過。
- Chrome 159 執行[機器維護流程](../../../tests/browser/machine-journey.cjs)，使用去識別資料，攔截所有 API，模板及 .gedrel 留在測試記憶體。未操作真實 Jenkins、Jira、Google Sheet 或個人模板。
- 另通過 12 組 Chrome 回歸，包括環境選擇、QA 缺列、Google 模板、SIT 建置、DB 缺漏、手動退版、舊版退版相容性、版號差異、Weblogic 輸出、跨群組輸出、使用者流程圖和工作區設定。
- 相同樣本在 1440 × 960 和 1280 × 800 比對設計與產品的十種狀態。抽查表單、篩選、按鈕及表格的位置與尺寸，列選單相對點擊列量測。兩種視窗的最大差異均為 0 CSS px。使用不同腳本內容時，明細欄寬會隨文字長度改變。

## Windows 啟動

原始 UTF-8 批次檔在字碼頁 950 重現「找不到 Node.js」亂碼。[啟動.bat](../../../啟動.bat) 保持 UTF-8 無 BOM 與 Windows 換行，讀取中文前切到 65001，結束時保留啟動程序的結束碼並還原字碼頁。

在子程序模擬缺少 Node.js，起始字碼頁 950、437、65001 都正確顯示中文提示、回傳 1 並還原原值。另從 950 在中文目錄實際啟動，確認主控台顯示「GED 上版工具」與本機網址。測試連接埠 48176 回應 HTTP 200，內容與當時的正式頁檔案一致。驗證後已關閉該次測試服務。
