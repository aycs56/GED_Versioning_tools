# DB 空白模板列缺漏誤判驗收

日期：2026-12-02（Asia/Taipei）。工作位置：`D:\GED_Versioning_tools`／`main`，起始版本 `b9d6d2d`，起始工作區乾淨。本次未修改 `_dispatch`。

## 問題與原因

使用者只在 QA ReleaseTRM 的 Draw Center V2 Patch DB 填寫 DEV 112、腳本與 SIT `61 64`；其餘 DB 列只有 job 名稱。SIT_UAT 顯示五列「DB 類無腳本」，加上有效列尚無 UAT No. 的提醒，合計六項缺漏並阻擋全部推送。

產品 `rowState`、`isGapVisible`、`collectGaps` 與領域函式 `collectGaps` 原本以「存在同名 ReleaseTRM 列」作為 DB 檢查條件，誤把模板的 job 名稱當成已填上版資料。

修正後按每列自己的 SIT job 對應資料，只有 B／E 有填或 C 有實際腳本才檢查 DB 缺項；C 空白、純空白及 N/A 不算實際腳本。DB 判別沿用通用名稱規則，沒有特定 job 白名單／排除清單。取消此次需上版仍排除；已有資料但缺腳本或 SIT 版號仍阻擋。

## 驗證結果

- 修正前：12 項領域測試中 4 項失敗，明確重現五列空白 DB 被阻擋；8 項相鄰行為通過。
- 修正前瀏覽器：實際產品 HTML 顯示 6 列、5 列阻擋、缺漏 6 項、全部推送停用，與使用者畫面一致。
- 修正後：`npm.cmd test`，20 個測試檔、82 項通過；`npm.cmd run typecheck`，exit 0。
- Edge 158.0.4370.45，1440×900：產品及 canonical 設計均顯示 1 列、0 列阻擋、缺漏 1 項，全部推送可用；缺漏明細為「阻擋 0、提醒 1」。保留未填 UAT No. 與未選腳本環境提示。
- 取消「只看本次上版」後，五列未填資料顯示灰色，不標錯。
- 另一個 `Future Service DB Patch` 逐步填入自己的資料：只有腳本時報缺 SIT 版號；只有 DEV 版號時報缺腳本；有 SIT 版號但腳本 N/A 時仍報缺腳本。與 Draw Center 列彼此獨立。
- 取消該列此次需上版可解除該列阻擋；清空所有版本／腳本後，列表與缺漏立即歸零。
- 測試腳本曾在取消核取方塊後等待已被篩選移除的元素而逾時；改用實際點擊後驗證列表結果，沒有修改產品處理方式。隨後完整產品／設計旅程通過，無 pageerror 或未預期網路請求。

## 範圍與證據

- 單元回歸：`tests/domain/gaps.test.ts`；瀏覽器旅程：`tests/browser/db-gap-journey.cjs`，沿用專案接受已安裝 Playwright Browser 的 CommonJS 介面。
- [產品畫面](screenshots/db-gap-product.png)、[設計畫面](screenshots/db-gap-design.png)。S03 的 `#suGrid`、`#onlyThis`、`#btnGaps`、`#btnPushAll` 沿用既有版型及文案，只修正逐列資料判斷；未新增視覺設計。
- 宿主為 PowerShell、danger-full-access、approval=never；專案讀寫、Node 測試及隔離瀏覽器已實際執行。瀏覽器從記憶體供應產品／設計與 API fixture，不讀個人憑證、不存使用者上版檔，也沒有送出 Jenkins 建置。
- 瀏覽器 context／程序與本次 CLI session 已關閉；保留上述兩張正式驗收圖片。本次只建立本機修正提交，未推送 GitHub。
