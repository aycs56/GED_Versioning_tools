# 手動 UAT No. 取得退版號驗收

日期：2026-12-02（Asia/Taipei）。工作位置：`D:\GED_Versioning_tools`／`main`，基線 `bd91f63`，起始工作區乾淨。

## 需求與完成行為

使用者要求手動填入 G 欄後也取得 H 欄，並先確認該列 UAT job 的當前最新版本，再取上一個版本號。既有 G 欄僅保存手填值；H 原本只能從成功推送紀錄取得。

- G 修改為非空值後，失焦或 Enter 查詢同列 UAT job。取最新與上一筆實際建置，例如最新 302、上一筆 298 時填 H＝298；即使 G 手填 123，仍保留 123。不以 G 或最新版號減一，也不限上一筆必須 SUCCESS。
- 本機 `/api/last-build` 的 `previous: true` 模式只對 Jenkins 發出 GET，讀取 `api/json?tree=builds[number,result]{0,2}`。Jenkins 官方 [Job 原始碼](https://raw.githubusercontent.com/jenkinsci/jenkins/master/core/src/main/java/hudson/model/Job.java) 說明 `getBuilds()` 首筆是最新建置，並以 `builds` 匯出近期建置；呼叫方式依 [Remote Access API](https://www.jenkins.io/doc/book/using/remote-access-api/)。既有一般 lastBuild 讀取保持原路徑。
- 查詢中／失敗顯示於 H；無上一筆或錯誤回應不填 0、不推算號碼，Enter 可重試。每列獨立；連續改值、清空或換文件後不接受舊回應。
- 新增可選的 `rollbackNo`，隨上版檔保存並帶入環境表與輸出。未支援退版的機器仍顯示 X；舊檔無此欄位仍可開啟。手動讀取不建立推送紀錄，正常確認推送仍以觸發前最新號碼更新退版號。

## 實測結果

- 實作前新增測試：6 項失敗，10 項相鄰測試通過；瀏覽器在等待 H 更新時失敗，重現 G 不觸發查詢。測試 fixture 曾因缺少輸出設定而失敗，補齊 fixture 後才確認產品的失敗點。
- 實作後 `npm.cmd test`：20 個測試檔、89 項通過。`npm.cmd run typecheck`：exit 0。
- Edge 158.0.4370.45，1920×1080，`tests/browser/manual-rollback-journey.cjs` 通過：非逐鍵查詢、失焦／Enter、Enter 後失焦去重、跳號、手填值保留、兩列獨立、失敗重試、舊回應與清空防護、snapshot／applyDoc 重開、環境表及輸出、不退版 X。
- 同次瀏覽器以記憶體 API 驗證正常推送：預覽最新 400、成功回應新版 401／退版 400，最後 G＝401、H＝400；並非手動查詢的上一筆 399。總計 8 次讀取 API、1 次明確點擊確認後的模擬推送；手動輸入過程 0 次推送。
- canonical 設計使用獨立 mock 歷史，實際操作 G 後得到相同 H。產品／設計均無 pageerror 或未預期網路請求。
- `tests/browser/db-gap-journey.cjs` 回歸通過：產品／設計均為 1 列有值、5 列空白時只顯示 1 列，0 阻擋、1 提醒；新 DB job 仍逐列檢查。既有兩張 DB 驗收圖片未變動。

## 證據與限制

- [產品畫面](screenshots/manual-rollback-product.png)、[設計畫面](screenshots/manual-rollback-design.png)，可見手填 G＝123 與 H＝298。
- 宿主 PowerShell、danger-full-access、approval=never；本機讀寫、Vitest、TypeScript 與隔離瀏覽器實際執行。瀏覽器從記憶體供應 HTML／API，不讀個人憑證、不寫使用者上版檔；測試結束關閉 context 與瀏覽器。
- 未連線真實 Jenkins、未觸發真實建置；遠端 API 權限與實際站台回應尚未驗證。此交付為本機來源變更，未推送 GitHub、未替使用者重啟正在使用的服務。
- 更新含伺服器程式：使用者先儲存上版檔，再重新啟動工具並開啟原檔即可使用；已有 G 值可按 Enter 取得 H。
