> 歷史證據：本檔保留隔離分支的原 QA 敘述與雜湊，不代表目前主專案的最終驗收。主專案收尾見 [D40 驗收紀錄](header-reference-link-acceptance.md)。原 run 的 4 張圖片已逐位元組複製到本專案：
> [產品 1280](screenshots/header-dispatch-product-1280.png)、[設計 1280](screenshots/header-dispatch-design-1280.png)、[產品 1440](screenshots/header-dispatch-product-1440.png)、[設計 1440](screenshots/header-dispatch-design-1440.png)。下文暫存路徑及 stdout 行號僅為來源追溯。

# Header 外部參考入口產品驗收

2026-12-02，run `run-20261202-122814-f6a1`。T2 的五項驗收通過。本輪 `T2-a3` 直接檢視四張原始 PNG，補齊 review#3 的 F1。瀏覽器操作沿用 `T2-work-2` 的實測紀錄。

## 受驗版本

產品提交為 `1fb208d9efe4675cc53979bb232ad0add71af3fc`，設計為 `dd2bf8f220d045f20435d65fc371b66ebbe3bde2` 的 S01 v1.8。操作報告保存在 checkpoint `e310cef089a8c17668887cee4754511d75613da7` 的同名文件。`T2-a3` 的 HEAD 為 `1d544bafe7f006f29e76745f65953dbeb5cff6d3`，與 checkpoint 的提交樹只差該報告。已另核對本工作樹的產品、設計 HTML、依賴鎖檔與兩個歷史檔測試檔，均與產品提交相同。

| 受驗檔案 | SHA-256 |
| --- | --- |
| `app/index.html` | `39047f6344298db23eda007b7d3949edd670c3a67a0d96b36cdadbdb8592de05` |
| `docs/ai-team/design/release-tool-design.html` | `386db22aff910722e6cf1d7f9c26faa4ef97746d5230d5a320e8cbb1631691f8` |
| `package-lock.json` | `bcc3bb38662398c982cadf654046fe7d2b6207593411157d3519c298247e9206` |

## R1-AC1　兩個尺寸的 Header 與鍵盤焦點

依 `design-handoff.md#s01-header-v18` 比對。兩張產品圖的左方均可讀到 `TRM-42634.gedrel` 與「未儲存的變更」。右方依序看得到「開啟舊檔」、「儲存」、「匯入 Google Sheet」及唯一的「上版服務與功能對照」。最後一個連結為白字、實心藍底、無底線。文字完整且置中，焦點外框四邊都看得見，與相鄰按鈕及視窗邊緣均有留白。

| 視窗 | 匯入右緣 → 連結左緣 | 連結寬 × 高 | 右側留白 | 本輪影像比對 |
| --- | --- | --- | --- | --- |
| 1280×800 | 1101 → 1113 px | 147 × 36 px | 20 px | 頂端 56 px 全寬 RGB 相同 |
| 1440×900 | 1261 → 1273 px | 147 × 36 px | 20 px | 頂端 56 px 全寬 RGB 相同 |

前輪以 Edge `158.0.4370.45`、Playwright `1.66.0-alpha-2026-11-18`、裝置像素比 1 量測。兩個尺寸均由匯入按 Tab 到 `#header-service-reference`，再按 Shift+Tab 回到匯入。字級 13 px、字重 600、行高 19.5 px、底色 `#0058c7`，焦點框 3 px、外移 2 px。匯入控制項仍可打開並關閉對話框。產品 DOM 中 `#historyReview` 與 `[data-design-only="true"]` 數量均為 0。

### 四張可直接開啟的原圖

以下路徑相對於 `C:/Users/User/AppData/Local/team-dispatch/projects/GED_Versioning_tools_dis-b9f0cd741c/runs/run-20261202-122814-f6a1/`。本輪逐張開啟並從檔案位元組重算 SHA-256，與 `qa-runtime/product-screenshots.json` 及 checkpoint 報告第 63–66 行相符。原始行號對應 `attempts/T2-work-2/stdout.jsonl`。

| 影像路徑 | 原始行 | 位元組 | SHA-256 |
| --- | ---: | ---: | --- |
| `qa-runtime/product-1280.png` | 94 | 235112 | `28c946ab32597444853f19219cd7d86500174c999245b1073d2c6c4bacf120e5` |
| `qa-runtime/design-1280.png` | 63 | 235717 | `c0b790659ba30c966120927906c67f43cdf501c995ca01bfc702aefc2e8c5f6a` |
| `qa-runtime/product-1440.png` | 63 | 283432 | `349de457bcad6269de7e33ca2047d8ea9602be96e8a48d6148cabaac9db3ad84` |
| `qa-runtime/design-1440.png` | 96 | 284117 | `edaca49a02ecc7f7d038b5c25696441bae567db018449a2dcd18485278f2d48b` |

## R2-AC1、R2-AC2　開頁與原頁續編

`T2-work-2` 於隔離的瀏覽器 context 封鎖 service worker，先安裝 `context.route('**/*', ...)`，再載入產品。預期每次啟用只增加一頁，保留原頁草稿。實測 DOM 原始 href 與兩次新頁的首次 GET 均逐字等於 `https://igxy0zaeo1r.sg.larksuite.com/wiki/DTv4w1WeWiAVfxkZ7IXlXIV4gOh?from=from_copylink`。

| 啟用方式 | 開啟前後頁數 | 返回時的 `#jiraSrc` | 在同欄追加後 |
| --- | --- | --- | --- |
| 滑鼠點擊 | 1 → 2 | `QA-812-DRAFT` | `QA-812-DRAFT-M` |
| 從匯入按 Tab，再按 Enter | 2 → 3 | `QA-812-DRAFT-M` | `QA-812-DRAFT-M-E` |

兩次操作前後，原頁皆維持 `http://127.0.0.1:4173/`、`#releasetrm` 畫面與「未儲存的變更」標示。`performance.timeOrigin` 始終為 `1796186685140.7`，navigation entry 數始終為 1。逐次操作見 `attempts/T2-work-2/stdout.jsonl` 第 65 行。

## R3-AC1　取消覆蓋與開啟所選歷史檔

使用記憶體清單 `QA-HEADER-812.gedrel`、`QA-ARCHIVE.gedrel`。儲存及開啟對話框均指向受驗工作樹的 `wt/T2-a2/version history`。Header 中「另存新檔」數量為 0。

1. 儲存時輸入 `812`。建議清單與基底檔名欄的左緣同為 449 px、寬同為 470.578125 px。右側固定顯示 `.gedrel`。選取建議後可將 `QA-HEADER-812` 改成 `QA-HEADER-812-X`。
2. 改回既有名稱後立即出現同名提示。按儲存，確認框列出 `QA-HEADER-812.gedrel`。取消後整段 `/api/save` 請求數為 0。
3. 開啟舊檔只有一個關鍵字輸入與下拉選單。輸入 `812` 後只剩目標檔，選取時開檔請求數為 0。按「開啟檔案」並確認取代後，送出一筆 `POST /api/open`，內容為 `{"name":"QA-HEADER-812.gedrel"}`。檔名隨即更新，來源 Jira 顯示 `QA-memory-opened`，狀態變成「已儲存」。本輪正常旅程共兩筆 `GET /api/history`。

操作證據見 `attempts/T2-work-2/stdout.jsonl` 第 69、78 行。另一次使用 `envs: []` 的精簡文件可送出開檔請求，但畫面顯示失敗，草稿 `QA-812-DRAFT-M-E` 保留。`src/domain/schema.ts:52` 接受空陣列，`app/index.html:1378` 會取用第一筆環境。成功開檔的完整旅程使用含一個合成環境的文件。

## 安全檢查

產品連結的 `target` 為 `_blank`、`rel` 為 `noopener noreferrer`，可及描述為「在新分頁開啟」。兩次新頁首次導覽均由 context 攔截並以記憶體 HTML 回應，兩頁的 `window.opener` 皆為 `null`。操作期間未連線私有 Wiki、未觸發 Jenkins，也未寫入使用者存檔。US-10 Lark 雲端存送維持延後。

## R4-AC1　正式測試與適用範圍

本 run 的 `out/report.md` 中，`verify T1 @ 1fb208d9efe4` 兩筆紀錄分別為 `npm.cmd test` exit 0 及 `npm.cmd run typecheck` exit 0。共 14 個測試檔、52 項通過，型別檢查為 `tsc --noEmit`。`tests/server/versionHistory.test.ts` 的 18 項涵蓋專案內目錄、第一層清單、開檔、同名與路徑限制。`tests/server/historyWrites.test.ts` 的 3 項涵蓋競爭寫入、未授權覆蓋時保留原位元組，以及確認覆蓋後備份。上述磁碟行為由 runner 測試覆蓋；瀏覽器旅程量測畫面與記憶體 API 請求。

兩張產品截圖另可見既有側欄「設計審閱專用」與主畫面「貼上範例資料（設計稿示範）」。本次 T1 的產品差異僅含 Header 連結及兩條樣式。這些既有文字與本次指定排除的 `#historyReview` 分別記錄。最終整合提交的正式驗證屬 R4-AC3。