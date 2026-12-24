# SIT_UAT 版本差距與腳本環境狀態驗收

## 2026-12-24 · US-03 ICS 與 CBS 的部署版號

- 在基線 `32e05d2` 重現兩個 Job 的 HTTP 422。最新一筆描述直接在 `Server Deployment :` 後列出版號，舊解析器只認括號或標記。另以測試確認舊規則會把 `N/A, [list] [42]` 誤讀為 42。
- [解析測試](../../../tests/domain/sitVersionGap.test.ts)和[本機 API 測試](../../../tests/server/sitVersionGapRoute.test.ts)涵蓋兩個名稱、空白差異、無效值、舊格式與 UAT 建置號的區分。全套 246 項測試、型別檢查、版本差距與 UAT 設定兩組瀏覽器測試通過。
- 經使用者確認重啟本機 4173，服務回報 `sitVersionCheckVersion=4`。透過 `/api/sit-version` 唯讀查詢，CBS 的 UAT #41 回傳 SIT 105，ICS 的 UAT #8 回傳 SIT 17，均為 HTTP 200。未觸發建置。
- Chrome 159 隔離視窗以兩列測試資料模擬 422，再按「檢查版本差距」讀取上述實際結果。兩格 E 欄只顯示 105、17，錯誤、提示和黃底均清除。模擬舊版服務 3 時顯示重啟提示，未送出版本查詢。

## 2026-12-23 · US-03 主控台的 `[sit]` 版號

- 在 Windows、Node 24.19.0、基線 `5ada75e` 重現。UAT 建置 #18 的主控台含 `[description-setter] Description set: [sit] 128`，舊解析器漏讀，`/api/sit-version` 回傳 422。舊規則也會將 `[sit] N/A, [list] [42]` 誤判為 42。
- [解析測試](../../../tests/domain/sitVersionGap.test.ts)及[本機 API 測試](../../../tests/server/sitVersionGapRoute.test.ts)確認前者回傳 HTTP 200、`buildNumber=18`、`sitVersion=128`，後者沒有可用版號。原有括號及 DB 格式通過。全套 224 項測試及型別檢查通過。
- Chrome 159 隔離測試以模擬 Jenkins 回應和正式解析器重現查詢失敗後重試。按「檢查版本差距」後，E 欄只顯示 128，沒有錯誤、黃底、提示或連結。舊服務版本 2 顯示重啟提示，未送出查詢。版本差距與 UAT 設定兩組瀏覽器測試通過。未連線至正式 Jenkins。

## 2026-12-22 · v3.6 與同版不提示

依使用者後續指示，同版不提示。以下結果取代 12 月 2 日的同版警示與建置號提示。原程式在差距為 0 時回傳 `warning: true`，滑鼠停在 E 欄也會先看到 UAT 建置號。修改前已分別用領域測試和 Chrome 重現。

- [正式畫面](screenshots/sit-gap-v36-product.png) 和 [設計稿](../design/screenshots/sit-gap-v36.png) 採相同測試資料與表格捲動位置。Chrome 159、1440 × 960、DPR 1，截圖逐像素一致。原生提示另由瀏覽器檢查完整文字。
- [瀏覽器測試](../../../tests/browser/sit-version-gap-journey.cjs) 驗證差距 +5、+4、+1、0、−1。只有 +5 和 −1 顯示黃底、警告和「開啟 SIT」。同版只剩版號，沒有 title 或按鈕。重新查詢由 −1 變為 0 時，原警告和連結同步清除。
- 版號不同時只顯示本次 SIT 版號、UAT 已部署的 SIT 版號與差距。以滑鼠或 Enter 開啟模擬 SIT job 新分頁，驗證資料夾路徑、連續空格及新分頁無法存取原視窗。SIT 基底網址無效時仍標黃，隱藏連結。
- 重查、過期回應、失敗、空白、V／W 複製與腳本環境狀態通過。另回測 QA 的 F 欄、UAT 設定、缺漏列、新增機器及工作區設定。測試攔截 Jenkins 請求，沒有觸發建置。
- 最終 `npm.cmd test` 30 檔共 207 項通過，`npm.cmd run typecheck` 通過。本機 4173 的首頁與修改後的 `app/index.html` 相同。

## 歷史驗收

2026-12-02（Asia/Taipei），主工作區 `D:\GED_Versioning_tools`／`main`，基線 `a3df0b6`，起始乾淨。

## 已確認規則

- 使用者要求 E 欄比較 UAT 最新建置的主控台 description-setter 版本 X；起初依文字澄清採用反向差值，後續 LGW 的 E=80／X=79 例子明確指出應正常。因此依最新例子修正為 **E−X≥5 或 E−X<1** 標黃；只有 1～4 不提示。E=80／X=79 為差值 1，不標黃。
- 黃色文字「版本差距過大，請與開發確認」，不更動 E／G／H、不阻擋推送或輸出複製。tooltip 呈現來源建置與比較值；讀取失敗／找不到版本保留未完成狀態，不假裝通過。
- 使用者追加腳本環境按鈕三色：未勾紅、部分黃、全部綠，均為實心。依當列實際可選 Farm 計數，忽略已失效的選項；沒有對應機器為紅色，無腳本沿用原文字。

## 實作與驗證

- 先取得最新 UAT 建置號，再 GET 固定的 `/{number}/consoleText`，避免 latest 在兩次查詢間移動。只解析最後一筆 description-setter；相容 `【 X 】`／`[ X ]`／`[build no.] X`，不以腳本檔名、其他日誌數字或 UAT 建置號代替。前端及存檔不含完整主控台。
- 前端進入 SIT_UAT 時查詢顯示中的有版號列，30 秒內相同輸入沿用結果；「檢查版本差距」可重讀。併發上限 3；WeakMap 保存短期狀態，E／job／文件變更後舊回應無效。
- 新測試先於未實作時失敗；新增領域 19 項、Jenkins 讀取 9 項、HTTP 路由 3 項。LGW 方向與 DB 格式追加測試先重現 5 項失敗，再修正。完整 `npm.cmd test`：25 檔、166 項通過；`npm.cmd run typecheck` exit 0。
- 測試涵蓋差值 5／4／1／0／−1、空白與非整數、最後描述優先、無可解析描述、HTTP 401／403／404、登入 HTML、跨主機轉址、寫入端點拒絕、連線失敗與 CSRF。確認只用 GET，不回傳測試日誌或 Token。
- `tests/browser/sit-version-gap-journey.cjs`，Edge 158.0.4370.45：產品與 canonical 的黃色條件（包括精確 E=80／X=79）、失敗原因、兩模式複製全部／分環境複製、三色按鈕與實際勾選切換皆通過。產品另驗證快取、最多 3 個併發、E 改值後過期回應不覆蓋、手動重試成功後清除失敗、舊後端明確提示且不誤送 API。
- 回歸通過：環境列勾選／存檔、手動退版、G/H 紅標、DB 不查退版。舊瀏覽器測試的環境退版欄原以絕對第 9 欄定位；新增勾選欄後已改依唯讀版號欄定位，不改產品退版行為。回歸時未覆寫歷史截圖。
- 實際檢視新畫面：[E 欄產品](screenshots/sit-version-gap-product.png)、[E 欄設計](screenshots/sit-version-gap-design.png)、[按鈕產品](screenshots/script-env-states-product.png)、[按鈕設計](screenshots/script-env-states-design.png)。黃色與三色文字可讀，沿用水平捲動與既有版型。

## 真實唯讀核對與啟用限制

- 依使用者截圖指定的 WNP Job，以新版讀取函式及本機既有設定／憑證執行唯讀 GET，成功取得最新 UAT 建置 **#6**、description-setter 版本 **X=5**，HTTP 200。僅輸出這些數值，沒有記錄主控台、主機或憑證，也沒有觸發建置。
- 後續回報「一直未完成檢查」時，實際讀到 LGS DB 為 HTTP 200，但舊解析回 422。只檢視 description-setter 行（腳本檔名遮罩）確認 `[build no.] 197`，使用者也提供 Draw Center 的相同格式。補正後真實唯讀取得 LGW **UAT #29／X=79**、LGS DB **UAT #82／X=197**、Draw Center DB **UAT #23／X=64**；三筆 HTTP 200，無建置觸發。
- 自動化瀏覽器與 HTTP 測試使用隔離 context／loopback 隨機埠、記憶體回應和剪貼簿 spy；其中外部請求為 0。上段真實核對是另一次有界 GET，不混稱所有驗證皆無外部連線。
- 4173 後續已由使用者載入初版 `sitVersionCheck:true`，但本次 DB 解析修正需要 `sitVersionCheckVersion:2`。前端檢查能力版本，避免一直呼叫舊解析而誤認重試無效。需要手動關閉舊服務、重新執行「啟動.bat」並刷新頁面；先前工具政策拒絕自動重啟，未改換方式或重試被拒操作。按鈕顏色等純前端變更可刷新取得。
- 本次本機提交，未推送遠端；未修改使用者上版檔。前項環境表功能已獨立提交 `a3df0b6`。
