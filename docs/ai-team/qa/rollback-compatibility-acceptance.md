# DB 免退版與舊後端回應診斷

2026-12-02（Asia/Taipei），`D:\GED_Versioning_tools`／`main`，起始版本 `62e4f5f`、工作區乾淨。

## 實證原因

使用者截圖顯示 Jenkins 有最新 23 與上一筆 22，但 H 顯示讀取失敗；另補充 DB 類 Job 不需退版號，一般 Job 也失敗。

當時本機 4173 由 PID 41684 的 Node 服務監聽，啟動時間 15:20:20，早於手動退版功能更新。`npm start` 使用 `tsx src/server/index.ts`，不會自動重新載入後端；HTML 卻由檔案即時提供，因此新版網頁與舊後端並存。

| 唯讀查詢 | DB 範例 | 非 DB 範例 |
| --- | --- | --- |
| 舊 4173 服務，請求含 previous=true | HTTP 200、ok=true、number=23，無 previousNumber | HTTP 200、ok=true、number=13，無 previousNumber |
| 新程序載入目前 fetchLastBuild 程式 | 最新 23、上一筆 22 | 最新 13、上一筆 12 |

新版網頁收到舊服務缺欄位的成功回應，原先報「沒有可用的上一筆建置號」。原因為前後端版本不一致，而非 Jenkins 沒有歷史。真實查詢只使用現有應用程式憑證機制發出 GET，不輸出憑證、不送建置；上表不保存內部主機網址與帳號。

## 修正與驗證

- DB 名稱依別稱、SIT job、UAT job 的獨立 DB 詞（不分大小寫）判斷，不限定已知 Job。H、環境表與輸出為 X，手動輸入不查詢，舊檔中的數字不觸發 H＞G 警示。一般 Job 與 DB 缺漏檢查沿用原流程。
- 成功回應缺上一筆欄位時，H 明示「請重啟服務」，提示先保存、關閉舊服務、重新啟動及整理頁面。真正的查詢失敗仍顯示原錯誤與 Enter 重試提示。
- 修正前：3 個領域輸出測試失敗；瀏覽器明確重現 DB 顯示舊數字 999 而非 X。修正後 `npm.cmd test`：20 檔、92 項通過；typecheck exit 0。
- Edge 158.0.4370.45、1920×1080：`rollback-compatibility-journey.cjs` 產品／設計均驗證三種 DB 識別、輸入／Enter 零查詢、舊號忽略、一般列 H＝12、環境表／輸出 X；產品另涵蓋舊服務提示及換新回應後重試成功。
- 相鄰回歸：`manual-rollback-journey.cjs`、`uat-version-warning-journey.cjs`、`db-gap-journey.cjs` 全部通過；既有證據截圖保持原位元組，回歸截圖僅留記憶體。新測試曾以 hidden 等待透明 toast 而逾時，確認產品採 opacity 收起後改為等待 on class 移除，未更改產品。
- [產品畫面](screenshots/rollback-compatibility-product.png)、[設計畫面](screenshots/rollback-compatibility-design.png)，共同 fixture 顯示三列 DB 為 X、一般列 H＝12，無 pageerror／未預期網路請求。依既有 impeccable 原則檢視配對畫面，無本次範圍待修項。

## 執行限制與重啟

使用者已明確授權「不用儲存直接重啟」。嘗試的命令先核對 4173／PID 41684，準備停止該 Node 並以相同埠及 live 設定啟動新版，使用 Hidden 視窗。`exec_command` 在建立 PowerShell 程序前回覆 `CreateProcess … rejected: blocked by policy`，沒有程序輸出或 exit code；未提供細部原因，不能視為已執行，也不能推定 Windows 權限問題。原始呼叫與拒絕訊息保留於本次工具紀錄，沒有換 shell、包裝或拆分重送。

程式修正與真實唯讀查詢已驗證；已請使用者關閉原啟動視窗、重新執行 `啟動.bat`，本機服務重啟待確認。未宣稱已替使用者重啟或已部署；本次只建立本機提交，不推送 GitHub。

後續回驗（同日）：在 K 欄與確認按鈕調整期間，偵測 4173 已由新 PID 42864 監聽，啟動時間 16:57:40。經目前服務發出一次非 DB 範例唯讀查詢，HTTP 200、ok=true、number=13、previousNumber=12。重啟待確認事項解除；此為後續觀察與唯讀驗證，不代表先前被拒的重啟命令曾執行。
