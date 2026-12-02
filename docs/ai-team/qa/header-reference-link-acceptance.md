# D40 Header 參考連結：主專案驗收

日期：2026-12-02（Asia/Taipei）。交付位置：`D:\GED_Versioning_tools`，`main`。結果：Header 入口已整合，範圍內驗收通過。使用者已要求 GPT 繼續完成；本次沿用已審設計，保留主工作區原有實心按鈕與其他修改。

## 交付行為

「上版服務與功能對照」位於「匯入 Google Sheet」右側，使用原生連結，在新分頁開啟使用者指定的完整 Lark Wiki 網址。`target="_blank"`、`rel="noopener noreferrer"`；可及性描述為「在新分頁開啟」。原頁保留未儲存內容，仍可編輯。產品只新增一個 anchor 與兩條 Header 連結樣式，未改動 API 或檔案流程。

目的網址：<https://igxy0zaeo1r.sg.larksuite.com/wiki/DTv4w1WeWiAVfxkZ7IXlXIV4gOh?from=from_copylink>。

## 主專案實測

驗證實際工作區的 `app/index.html` 與 canonical HTML；來源 SHA-256、瀏覽器幾何量測、操作結果及 API 路徑記於 [原始結果](header-main-results.json)。主工作區包含接手前既有的 20 項修改與 11 項未追蹤檔，因此這是工作區驗收，不宣稱任一乾淨提交包含所有被測功能。

| 檢查 | 實際結果 |
| --- | --- |
| `npm.cmd test` | exit 0，20 個測試檔、73 項測試通過 |
| `npm.cmd run typecheck` | exit 0，`tsc --noEmit` 通過 |
| 1280×800／1440×900 | 產品與設計的新增入口位置、147×36 px 尺寸、12 px 間距一致；右側保留 20 px，無頁面水平溢出 |
| 鍵盤 | 從匯入按 Tab 到入口；3 px 可見焦點；Enter 正常開啟 |
| 滑鼠／Enter | 每次各新增 1 個分頁，網址含查詢字串完整相同，`window.opener === null` |
| 原頁延續 | 網址、載入時間戳、檔名、未儲存狀態與 Jira 內容不變；可繼續輸入 |
| 儲存回歸 | 標題「儲存」；外置 `.gedrel`；輸入欄與建議清單皆 470.578125 px；點選帶入後可修改；同名即時提示與覆蓋確認正常；取消未送出 `/api/save` |
| 開啟回歸 | 只有單一關鍵字輸入／下拉控制項；無匹配時停用開啟；選取不直接載入；按開啟並確認取代後，只送出一次指定檔名請求並顯示內容 |
| 執行錯誤 | 無 pageerror；Header 無「另存新檔」按鈕 |

使用 Edge 158.0.4370.45、Playwright 1.66.0-alpha-2026-11-18，裝置縮放 1。全部 HTTP(S) 請求由隔離 context 攔截，產品 HTML 與 GED SVG 來自實際專案檔案，API 與外部目的頁以記憶體 fixture 回應。沒有寫入使用者上版檔或呼叫 Lark／Jenkins。此次不驗證 Lark 登入權限、遠端文件內容或真實磁碟覆蓋；檔案後端由現有單元測試與 D39 紀錄覆蓋，既有 Windows 特定路徑限制仍見 [D39](history-acceptance.md)。

## 畫面與重跑方式

已實際檢視下列產品／設計畫面：文字可讀、焦點完整、Header 對齊，未出現遮擋。表格內容差異來自各自的既有初始化資料，不屬 D40 變更。

- 1280：[產品](screenshots/header-main-product-1280.png)、[設計](screenshots/header-main-design-1280.png)
- 1440：[產品](screenshots/header-main-product-1440.png)、[設計](screenshots/header-main-design-1440.png)

可使用已安裝 Playwright 建立 sandbox 啟用的 Edge Browser，呼叫 `require('./tests/browser/header-reference-journey.cjs')(browser, process.cwd())`，最後 `browser.close()`。腳本只攔截回應，不建立本機 HTTP 服務，會更新本報告旁的結果 JSON 與 4 張驗收圖片。外部 package 路徑不寫進產品依賴。

初次驗收 fixture 漏載 SVG，畫面出現破圖；補上專案 SVG 回應與圖片載入斷言後，完整旅程重跑通過，現存圖片均為修正後證據。產品程式未因此改動。

## 來源、調度與收尾

- 已審設計 `dd2bf8f`、隔離產品 `1fb208d9`、隔離 QA／交檢 `2e3fb0ab`，整合分支 checkpoint `7cf6189`；隔離階段為 52 項測試，與本次主工作區的 73 項分開記錄。[原調度 QA 紀錄與圖片](header-reference-dispatch-qa.md)保留歷史來源。
- 原 team-dispatch 的 T3 文件受 Claude 額度限制；使用者要求 GPT 接手後，補齊 T3 文件、T4 產物登錄及 T5 主專案驗證。這是 GPT 收尾，不偽造原 runner 的跨模型 final acceptance。
- 外部模型累計仍為 29／30 次，未增加預算、替換模型或修改 runner 權限。原受阻 run 與管理中的工作樹保留供追溯，交付以本機 main 為準。
- 依據接手前位元組基線，只將 D40 檔案／差異加入本機提交；保留原有修改與未追蹤檔。Git 作者沿用使用者提供的 `aycs56 <aycs56@gmail.com>`，不推送遠端。
- 正式證據依用途 `header-reference-link` 登錄於 `docs/ai-team/artifacts.json`，舊 D39 產物保留。以 `project-work-governance/scripts/retention_plan.py` 驗證雜湊與最近三版保留規則。
- 本次專用瀏覽器 context 與程序已關閉；未建立新測試伺服器，未建立或刪除真實上版檔。受阻 runner 的 checkpoint 與復原備份保留，不宣稱整個 team-dispatch 暫存區已清除。

本機提交 ID 與工作區保留核對結果見本次交付訊息；原始 run 狀態不受此紀錄改寫。
