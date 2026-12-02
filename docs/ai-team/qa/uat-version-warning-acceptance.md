# H 高於 G 的紅色警示驗收

2026-12-02，`D:\GED_Versioning_tools`／`main`，起始版本 `c014947`、工作區乾淨。

使用者要求同列 H 退版號高於 G UAT No. 時，G 顯示紅色警示。產品與 canonical 同步使用原有 `td.miss` 紅底／紅框／紅字，提示具體號碼及原因，並設定輸入框 `aria-invalid`。屬欄位提醒，未新增推送或輸出阻擋。

- 實作前瀏覽器明確失敗：H＝10、G＝9，預期標紅但未標紅。
- 實作後 Edge 158.0.4370.45、1920×1080，`tests/browser/uat-version-warning-journey.cjs` 在產品與設計各通過 8 組資料：H＞G、H＜G、相等、前置零及空白、G 非數字、舊推送紀錄、H 空白、H＝X。檢查初次載入、異步取得 H、修改 G、鄰列獨立、清空後保留既有缺 UAT 警示。
- H＝10／G＝9 標紅；H＝9／G＝10 不標紅，確認按數字而非字串比較。G 修改為 12，重新查得 H＝10 時無警示；G 改為 8，再取得 H＝10 後即標紅，不需重整頁面。
- `npm.cmd test`：20 個測試檔、89 項通過；`npm.cmd run typecheck`：exit 0；差異空白檢查通過。
- 依 impeccable 的範圍內檢視，實際產品／設計畫面均保留表格密度、欄寬及可編輯性。紅字 RGB(185,28,28)、紅底 RGB(254,226,226)，對比 5.30:1；未發現本次範圍待修項。
- [產品畫面](screenshots/uat-version-warning-product.png)、[設計畫面](screenshots/uat-version-warning-design.png)。欄位提示可辨識原因，表下說明列出標紅條件。

瀏覽器使用隔離 context 與記憶體 API，無 pageerror 或未預期網路請求；未連線真實 Jenkins、未送出建置、不讀個人憑證或改寫使用者上版檔。測試後 context 與瀏覽器關閉。本次只有前端與文件修改，本機提交，未推送遠端。
