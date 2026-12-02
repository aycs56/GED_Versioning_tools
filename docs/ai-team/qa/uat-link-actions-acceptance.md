# K 欄連結操作與推送按鈕驗收

2026-12-02（Asia/Taipei），`D:\GED_Versioning_tools`／`main`；基線 `9ba2e4d`，起始工作區乾淨。使用者先指定 K 欄改為開啟／複製連結，期間追加取消與確認推送尺寸不一致的截圖。

## 完成行為與範圍

- K 欄兩個按鈕保留原網址公式：基底＋編碼後 UAT Job。原生連結在新分頁開啟，設定 noopener／noreferrer；複製成功提示「已複製連結」，失敗時引導從開啟後的網址列複製。空 Job／待填 Job 或非 HTTP(S) 基底停用。
- 推送 footer 原本取消 36px、確認 44px，已統一為 128×44 px；單列與批次皆適用，取消不送建置。DB 退版預覽顯示 X，對齊已確認的免退版規則。
- 產品及 canonical 同步；未更換框架／視覺方向，未修改後端、存檔格式或推送參數。

## 執行證據

- `npm.cmd test`：20 檔、92 項通過；`npm.cmd run typecheck`：exit 0。
- Edge 158.0.4370.45，在 1920×1080 與 1440×900 操作產品與 canonical：滑鼠／Enter 開啟正確新分頁，原頁資料保留；滑鼠／Space 複製正確列的完整網址，包含空白、中文、&、/、# 的編碼。修改 UAT Job 後按鈕更新，空 Job 的兩鈕停用。
- 剪貼簿採隔離的邊界 spy，驗證應用程式提交的完整字串、拒絕後 fallback，以及兩種方法皆失敗時的訊息；未讀寫使用者 OS 剪貼簿。新分頁目標及 API 用記憶體回應，未連線正式 Jenkins／未送建置。
- 單列與批次確認視窗各測得兩鈕皆寬 128、高 44；實際點取消可關閉且沒有推送請求。單列 DB 預覽顯示 X。
- 初次驗證腳本在 canonical 嘗試覆寫唯讀的 U 變數而失敗；修正 fixture 沿用設計稿既有示範基底後，完整產品／設計旅程通過，無 pageerror 或未預期請求。屬驗證設定修正，未為此更改產品。
- 依 impeccable 對照配對畫面：按鈕沿用既有藍／綠、取消紅／確認藍，標籤完整、可見焦點及橫向表格操作保留；範圍內無待修視覺差異。設計稿仍有模擬結果選項，產品仍顯示真實觸發告知。

## 畫面

- K 欄：[產品 1440](screenshots/uat-links-product-1440.png)、[設計 1440](screenshots/uat-links-design-1440.png)、[產品 1920](screenshots/uat-links-product-1920.png)、[設計 1920](screenshots/uat-links-design-1920.png)。
- 推送按鈕：[產品](screenshots/push-actions-product.png)、[設計](screenshots/push-actions-design.png)。

本次為局部 UI 調整，使用臨時瀏覽器驗證，不新增只比對樣式的永久單元測試。context 與瀏覽器已關閉，正式驗收圖片登錄於 artifacts.json；原有截圖不覆寫。本機提交、不推送遠端。後續偵測原工具服務已重啟，非 DB 退版查詢經目前 4173 API 成功回傳 13／12，詳見先前相容性驗收的後續紀錄。
