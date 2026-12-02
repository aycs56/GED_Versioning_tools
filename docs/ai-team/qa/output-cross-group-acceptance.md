# 同名 Weblogic 跨群組補正驗收

2026-12-02（Asia/Taipei），主工作區 `D:\GED_Versioning_tools`／`main`，基線 `1ba2d46`，起始乾淨。

## 回報、原因與修正

- 使用者以 B2B CN／VN BO 的期望及實際 Jira 畫面指出同名仍未合併。前輪以欄位名稱取代標籤後，仍把 bucket 放在群組迴圈內；前輪測試也讓 CN／VN 使用相同群組，漏掉跨群組情境。
- 唯讀檢視已遮罩的內建種子，`B2B-LGS-GWBO01` 同時存在於 CN B2B／LottoCN.B2B 與 VN B2B／LottoVN.B2B。這是可重現的程式邊界問題，不假設使用者資料未填或服務未更新。
- 修正為同一輸出環境先依原群組順序收集全部合格 Weblogic 列，再於名稱首次出現處輸出一次完整面板。後續群組不重複面板、不額外堆空白行；DB／無 Weblogic 列及一般輸出仍保留原群組。
- 不同名稱、不同輸出環境保持分開。各部署列保留自己的 SIT／退版／UAT 版號，Stop／Start 同名去重，同列雙欄同值不重複。產品／canonical 及目前需求同步更新。

## 執行驗證

- 新增跨群組 B2B、不同 Farm 同名、混合 DB／普通列案例；舊碼先在 2 項跨群組案例失敗（同名面板重複），修正後 14 項 output 測試通過。
- `npm.cmd run typecheck`：exit 0。完整 `npm.cmd test` 最終 22 檔、132 項通過。
- 首次完整測試 131／132 通過：未改動的 historyWrites 覆蓋測試在本次新建暫存目錄 rename 出現 Windows EPERM。未改寫存檔實作或權限；測試自行清理後，以新暫存 fixture 單獨重跑 3 項通過，再跑完整 132 項通過。該次 EPERM 的外部原因未確認，並非工具 pre-launch policy 拒絕。
- `tests/browser/output-cross-group-journey.cjs` 在 Edge 158.0.4370.45 操作產品與 canonical 的複製全部／依環境複製，兩者與預覽一致。B2B 的同名面板只一份，內含 CN 45／16／450、VN 37／9／10；另名 CN01-A 面板分開。Farm1 的同名機器仍是獨立環境內容，不混入 B2B。
- 重跑前輪 `output-weblogic-journey.cjs`，產品／設計兩模式、名稱編輯後分／合併、分享說明及換行回歸全部通過。重跑時移除 screenshot 的 path 參數，未覆寫前輪歷史圖片。
- 實際檢視產品／設計 1920×1080 配對畫面，預覽中 CN／VN 同面板且號碼正確，模式說明反映跨群組規則；沿用既有版型，無本範圍待修視覺項目。

## 證據與限制

- [產品畫面](screenshots/output-cross-group-product.png)、[設計畫面](screenshots/output-cross-group-design.png)。
- API 與剪貼簿邊界以記憶體回應／spy 驗證，外部請求為 0；未讀寫 OS 剪貼簿、未登入真實 Jira、未觸發 Jenkins。使用去識別化 fixture 重現，沒有修改使用者文件。
- 本次前端修改刷新頁面即可載入，不需重啟後端。本機提交，未推送遠端；舊證據保留，新證據用途 `output-cross-group`。
