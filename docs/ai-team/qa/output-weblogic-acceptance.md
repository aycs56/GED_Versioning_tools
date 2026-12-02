# 輸出換行、Weblogic 分組及匯入說明驗收

2026-12-02（Asia/Taipei），`D:\GED_Versioning_tools`／`main`。基線 `1cbbfcc`、開始時乾淨。使用者先提供 Jira 輸出截圖，澄清 Execute 與 Deployment 為兩行相鄰、移除中間空白行，期間追加 Google Sheet 分享權限說明。

## 變更與原因

- 原生成器在 Execute 後主動加入空字串；已移除，預覽、複製全部、依環境複製均使用同一結果。環境與群組間原有分隔仍保留。
- 原獨立 Weblogic 以環境表獨立標籤為合併鍵，導致不同列名稱也合併。現在同一群組內比較完整欄位值，只忽略前後空白；欄內逗號清單不拆開重組。相同值可跨 WL／VN 或表合併，不同值分開。
- 保留原獨立標籤的 Stop／Start（同名去重、Start 逆序），同列雙欄同值不重複輸出；雙欄不同值各進入相應面板。無 WL／VN 的列仍在一般 Deployment 下。一般模式的混排維持原行為。
- 網址輸入框下明示「請先將 Google Sheet 文件權限設為『知道連結的所有人可檢視』」，並保留下載 xlsx 的替代方式。

## 執行證據

- `npm.cmd test`：22 檔、129 項通過；`npm.cmd run typecheck`：exit 0。新增 5 個輸出案例先在舊碼失敗，修正後通過；涵蓋兩模式換行、同標籤異名稱、同名稱雙欄／跨表、完整清單及空欄。
- `tests/browser/output-weblogic-journey.cjs` 在 Edge 158.0.4370.45 分別操作產品與 canonical：兩模式下實際點複製全部、Farm1／Farm2 分別複製，比對全部等於各環境串接且與預覽相同。
- 檢查 Machine-A 面板含相同名稱的多 Job、同列只一次；Machine-B 與 Farm2 的 Machine-C 分開；空值列仍輸出但不進面板。實際編輯環境表名稱，Machine-B 改 A 立即合併、改 D 再拆分。
- 初次瀏覽器產品旅程通過，canonical 一般模式仍有空白行而失敗。追查發現設計稿用固定字串、產品用可編輯模板；同步時未覆蓋設計的初始化行，且新面板片段誤帶產品模板符號。依此差異修正 canonical 的固定字串及 HEADER，完整產品／設計旅程重跑通過，無 pageerror／未知請求；沒有變更產品模板功能來迴避問題。
- 實際開啟網址輸入視窗，確認分享權限文字；1440×900／1920×1080 無對話框溢出。輸出配對截圖為 1920×1080，依 impeccable 檢查既有版型中的提示、預覽與按鈕，無本範圍待修視覺差異。

## 畫面與限制

- 輸出：[產品](screenshots/output-weblogic-product.png)、[設計](screenshots/output-weblogic-design.png)。
- 分享說明：[產品](screenshots/output-sharing-help-product.png)、[設計](screenshots/output-sharing-help-design.png)。
- API／外部 URL 全部隔離，剪貼簿只記錄應用程式提交字串，不讀寫使用者 OS 剪貼簿；未操作真實 Jira／Jenkins／Google。未變更任何文件權限，也不宣稱已驗證真實 Jira 渲染。
- 本輪不改後端，刷新頁面載入；前輪新增網址匯入本身的服務重啟限制見該輪紀錄。本機提交、未推送遠端；新證據登錄 artifacts.json，舊圖片未覆寫。
