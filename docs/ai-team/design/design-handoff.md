# 設計交接（產品實作用）

## S05 · ⑦ 複製 PSO 訊息 v3.20 · 2026-12-31

**正式頁面比對**　[實作截圖](../qa/screenshots/trm-prod-v320-product.png)與確認稿在 1440 × 620 px 範圍的 SHA-256 相同。Chrome 以鍵盤操作兩種複製按鈕，1280 px 寬度下表格未水平溢出。本機 4173 開啟已有工單的工作檔後，頁籤顯示 1 張，底色漸變，減少動態效果時維持靜態。

使用者追加[待查閃爍](screenshots/trm-prod-pending.png)，沿用 ⑦ 的 #tab-prod。僅有待查工單時在頁籤上顯示張數，底色每 1.8 秒漸變一次，文字不閃動。PM 及設計核對 ready、busy、error、empty、shared、missing、ok，Chrome 驗證 0、900、1800 ms 的色彩變化和減少動態效果設定，原按鈕位置不變。同步後 HTML SHA-256 `A013B22C707D219094094E3011B61EDFB7F07F2F8986E31E20D48BDF6A4A5B26`。

使用者確認[按鈕位置與分組](screenshots/trm-prod-v320.png)，要求直接完成正式頁面。PM 核對 US-07-PROD／FR-PROD 的[互動稿](release-tool-design.html#prod-missing)，標題右側藍色按鈕複製補填訊息，部署區段右側紫色按鈕複製該列 Job 的重跑訊息。目標為 app/index.html 的 #prodResults。沿用輸出 ③ 的按鈕、現有 32 px 小按鈕和複製成功提示，保留 ⑦ 捲動和單號連結。沒有新增圖像。外觀調整沿用前版累計 1／3。

Chrome 在 1440、1280 px 驗證三個按鈕的英文、換行、區段替換和可見範圍，讀取失敗的單沒有複製按鈕。互動稿用測試連結，產品用原單連結。使用者追加文字規則後，沿用原版面，訊息帶入「[部署區段] Job 名稱」。找不到區段時只列 Job 名稱。HTML SHA-256 `9D34A066BDB059DE10438D669C121C89C38C0F98C5EC891B0B0793EA384B5363`。

## S05 · ⑦ 檢查 TRM 版本號 v3.19 · 2026-12-31

使用者看過修訂稿後回報重啟仍未看到第 ⑦ 頁籤。依「同一張工單，同一個區塊」將 v3.19 接入[正式頁面](../qa/screenshots/trm-prod-v319-product.png)。Chrome 159 於 1280、1440 px 逐項比對八個元素。等入場動畫結束後，頁籤、按鈕、狀態、工單區塊、標題、連結、表頭與警示格的位置、大小、字級及顏色均與設計一致。保留原有背景及換行規則。檢查按鈕和單號連結可用鍵盤操作，未發現需要修正的視覺差異。

依使用者要求，改為[每張工單一個區塊](screenshots/trm-prod-v319.png)。PM 重驗 [HTML](release-tool-design.html#prod-missing)，同一張 TRM 只有一個標題連結、下方有兩筆缺漏，另一張單讀取失敗時另列原因。Chrome 重跑下列九種狀態及流程，已覆核文案和需求。目標 #prodResults 內每單一個 section，標題捲動時保留，右欄寬 25%。範圍內外觀調整 1／3。HTML SHA-256 `92415D33CFCCCD1D765D54C0126537DB9164B8FA370820BE40DAEC125EEB95C4`。

### v3.18 初稿與沿用流程

[漏填預覽](screenshots/trm-prod-v318.png)及[互動稿](release-tool-design.html#prod-missing)對應 US-07-PROD／FR-PROD。[流程圖](release-tool-design.html#flow)第 3 段最後一個入口開啟 ⑦。② 已建立的單號 → ⑦ 檢查 Jira → 開啟漏填工單 → 回 ⑦ 重新檢查。設計稿只用示範單號，產品的單號開啟 Jira 新分頁。

PM 對照 1440 × 900、DPR 1 的 Chrome 畫面，確認兩筆 LGW 都列出單號、SubSystem 與「未填寫」，略過兩筆 H5。檢查按鈕及 Enter 進入流程均可操作。已核對 ready、busy、empty、shared、error、token、restart、ok、missing 狀態（網址 #prod- 加狀態名）。文案覆核通過。沿用既有 GED 標誌、流程箭頭和 Glassmorphism，未新增圖檔素材。初稿的單號欄依使用者意見改為 v3.19 的分組標題。

HTML SHA-256 `1E223CADBBF367E420E40C5F77C1555A50C1B361BD927EB6A245D2E28C9AB0FB`。目標 `app/index.html` 的 #outTabs、#otab-prod、#flow。選取線 2 px，#prodCheck 至少 124 × 40 px，結果表固定表頭、容器高至多 52vh，兩側欄各 22%，其餘留給可換行的 SubSystem。1280 px 下頁籤可換列。沿用本機桌面版面。

## S05 · 輸出預設值 v3.17 · 2026-12-30

- [預覽與複製](release-tool-design.html#output)預設勾選「全選有內容的環境」。設計範例顯示 13 / 13，空白工作區顯示 0 / 0 並停用全選。手動調整後保留選擇。
- [Jira TRM建立](release-tool-design.html#jira-trm)步驟 1 預設選取「獨立 Weblogic」。上版檔與模板有儲存格式或 Farm 選取時，依儲存值還原。
- [Farm 選取測試](../../../tests/browser/output-farm-selection-journey.cjs)與[Jira 工單測試](../../../tests/browser/jira-trm-journey.cjs)涵蓋預設值、手動切換、開檔、模板與模擬建單。設計稿 SHA-256 為 `BE4951C1B69582B199A00C94DDE992E43DA2304651AE79932570E4D52124DDB7`。

## S05 · 輸出環境複選 v3.16 · 2026-12-30

US-07 依使用者指定，在 [預覽與複製](release-tool-design.html#output) 的三條紅字提示右側新增核取方塊，再於方塊右側依序顯示「彩票上版」、「ICS上版」、「CBS上版」。[設計稿](screenshots/farm-groups-v316.png)與[正式畫面](../qa/screenshots/farm-groups-v316-product.png)均以測試資料示範同時勾選 ICS 和 CBS。設計稿 HTML 的 SHA-256 為 `CC2C78A53BECAD5AA0A22904852B80DACB01508CC21FD08CDB3D8A0258689A0E`。

- `.farm-notes` 每列高 26 px，三個 16 × 16 px 核取方塊垂直對齊，與右側藍字相隔 6 px。整列可點擊，鍵盤以 Tab 移動、空白鍵切換。左側提醒提供核取方塊的輔助說明。
- [瀏覽器測試](../../../tests/browser/output-farm-selection-journey.cjs)核對八種選法、手動調整、全選、頁籤切換、讀檔及模板還原。Chromium 151 在 1280 和 1440 px 寬度下確認文字與方塊位置。範例有 13 個環境有內容，合併 ICS 與 CBS 後選取 11 個。

## S05 · DCS 工單提醒 v3.15 · 2026-12-24

US-07 沿用 v3.14 已確認的「Jira 工單 N」下方紅字位置與樣式。Codex 已核對[工單設計稿](screenshots/dcs-reminder-v315.png)與使用者指定的文字「需通知Sara要更新DCS」。本次設計稿 SHA-256 為 `C97BC61D4528588653D772BCCD3A5BDEC46D1967C5FBD4A343DBA5141F29C50B`。

- 每張工單的「內容順序」只要有 DCS 或 DCS PCSO 就顯示一行。若也符合 QA 提醒條件，兩則分行顯示，QA 在上。移除最後一個 DCS 環境後只移除 DCS 提醒。
- `.trm-dcs-reminder` 與 QA 提醒共用 14 px 紅色粗體，行高 21 px，與上一行相隔 4 px。提醒只顯示在畫面上，建單成功的原有提示視窗保留。
- Chromium 151、DPR 1 下比對[正式畫面](../qa/screenshots/dcs-reminder-v315-product.png)與設計稿。1440 px 的單一提醒與 1280 px 的雙提醒均符合預期。[瀏覽器驗收](../../../tests/browser/jira-dcs-reminder-journey.cjs)使用模擬 Jira。

## S05 · QA 測試通知 v3.13 與工單提醒 v3.14 · 2026-12-24

Codex 依本次需求覆核 [S05 互動設計](release-tool-design.html#qa-notices) 與[使用者流程圖](release-tool-design.html#flow)。使用者確認第 ⑥ 頁籤，指定移除訊息中的大括號，並將第 ② 頁籤的紅字移到「Jira 工單 1」這行下方。調整後需求覆核通過，使用者確認「位置正確」。設計稿 SHA-256 為 `D53FA6ADC18782A70CCF5EB47FF9A1672A4ADDFA68752266893527373738DDB0`。

- US-08、US-12　流程圖第 3 階段的「複製 QA 通知」和輸出第 ⑥ 頁籤都開啟 [#otab-qa](screenshots/qa-notices-v313.png)。兩則文字依序為 FarmH1、Farm1，免建單即可編輯。每個按鈕只複製對應文字，沿用現有的複製成功及失敗提示。切換頁籤保留修改，不寫入上版檔。
- US-07　[第 ② 頁籤的工單提醒](screenshots/qa-reminder-v314.png)放在每張「Jira 工單 N」下方 4 px，位於議題類型上方。依每張工單的 Farm 原始值判斷，兩個目標同時存在只顯示一次。已在設計稿核對 B2B、逐一加入、跨單移動及全部移除。提醒不進入 Jira 欄位。
- Chromium 151、DPR 1，1280 和 1440 px 寬度下六個頁籤均為一列。訊息區寬 880 px，文字框 740 × 60 px，複製按鈕 82 × 36 px，水平間距 16 px。提醒使用 14 px 粗體與現有紅色 `--err`。沿用流程圖 16 px SVG 箭頭，無新圖像。
- 正式頁面比對 [QA 模板](../qa/screenshots/qa-notices-v313-product.png)與[工單提醒](../qa/screenshots/qa-reminder-v314-product.png)的尺寸、文字、焦點與位置，均符合確認稿。已核對提醒顏色為 `#B91C1C`，避免套用一般段落的灰色。[瀏覽器測試](../../../tests/browser/qa-notices-journey.cjs)使用模擬剪貼簿與本機 API。

## S05 · 步驟 3 批次更新 Jira 狀態 v3.12 · 2026-12-23

Codex 依 US-07 與使用者補充的灰階條件覆核[互動設計](release-tool-design.html#trm-progress)。PM 覆核 passed。使用者於 2026-12-23 確認「此設計確認可行」。設計稿 SHA-256 為 `AD7B603B8183C7D2AC200F45766A7025AB6B8898BAB9509C1C2674ED8892E517`。

- 在 `#otab-trm` 步驟 3 的「新增 Jira 工單區塊」左側放置 `#trmProgress`。[只有草稿](screenshots/trm-progress-empty-v312.png)時按鈕為原生 disabled，灰底深灰字。[取得至少一張 TRM 單號](screenshots/trm-progress-v312.png)後顯示藍底白字。沿用現有按鈕與對話框，無新增圖像資產。Chrome 159、DPR 1、1440 × 970 及 1280 × 900 下按鈕約 148 × 36 px，間距 10 px。
- [確認更新](screenshots/trm-progress-confirm-v312.png)列出不重複的單號，預設聚焦取消。取消或 Esc 返回按鈕。確認後逐張更新，期間停用，`#trmProgressStatus` 顯示進度、更新及略過數量和未完成單號。核對過兩張草稿、兩張建單加一張草稿、取消、送出、重試與部分失敗。設計稿使用模擬資料，正式頁面為 `app/index.html`。

## S05 · 建單提醒與 Mark Su 上板計畫 v3.11 · 2026-12-23

Codex 依 US-07、US-08 覆核 [S05 互動設計](release-tool-design.html#output) 與 [Chrome 三欄預覽](screenshots/mark-su-lark-v311.png)。PM 覆核 passed。使用者於 2026-12-23 回覆「確認，套用上方三欄版」。設計稿 SHA-256 為 `1AA2D5080204ABC495118DA5CDB06EA49692FAE9B28667C1E92D0B8151D655E7`。

- 輸出 ② 在建立含 DCS 環境的工單並取得有效新單號後，顯示瀏覽器原生提示「要與 Sara 通知  DCS要上版本」。同單只提醒一次，關閉後可以核對結果。失敗及更新舊單不提醒。此提示由瀏覽器決定尺寸與樣式。
- 輸出 ③ 步驟 2 依序為「請審批」、「請開發檢查」、「通知 Mark Su 上板計畫(在Lark)」。沿用原有表單、即時預覽、複製及成功提示，無新增圖像資產。Chrome 1440 × 1024、DPR 1 下 `#tplMarkSu` 位於右欄，寬約 369 px、高約 281 px。綠色複製按鈕約 262 × 36 px。1280 px 下文字框寬約 315 px。
- 預設訊息保留使用者提供的空行。以 TRM 連結、TCG 單號及工單的時間與環境順序帶入欄位。複製只取對應訊息。設計稿已核對編輯、即時預覽與複製，自訂內容由上版檔保存。

## S03、S05 · UAT 版號填寫及 PSO 模板 3 v3.10 · 2026-12-23

Codex 依使用者指定的按鈕、覆蓋範圍和 D24、D32、US-04、US-08，覆核 [S03 互動設計](release-tool-design.html#situat)、[Chrome 填寫結果](screenshots/fill-current-uat-v310.png) 和 [S05 模板 3](screenshots/pso-direct-v310.png)。PM 覆核 passed。使用者於 2026-12-23 回覆「確認」，採用 v3.10 並套用至 `app/index.html`。確認時的設計稿 SHA-256 為 `9B6A5B0408C41BC382DF4B961D75AFBEEF9EC18B2D07BE80752C6BACEB2D803B`。

- 在缺漏與檢查版本差距之間加入 `#btnFillCurrentUat`。沿用綠色實心 `.btn.cta`，約 171 × 36 px。Chrome 159、DPR 1 於 1280、1440、2080 px 寬均可操作。截圖以 2080 × 960 呈現整張表格。
- 一次點擊讀取勾選且有 SIT 版號的列，填入 G 並更新 H。設計稿用模擬資料，三列由空白或舊值改為最新版本，未勾選的第四列保留 17。無推送動作。
- `#fillUatStatus` 顯示讀取進度及結果，操作期間停用按鈕。已核對無符合列、全部成功、部分讀取失敗與重試，失敗列保留原值。
- 輸出 ④ 依序列出 8 個模板。新增的「模板3：請直接執行此單」沿用摺疊區塊、`#pso-direct` 兩行文字框與藍色複製按鈕。模板 4 保留原有的 Job Steps 排序。Chrome 1440 × 1024 下輸入框為 692 × 55.5 px，原文與手動編輯後的複製結果皆已核對。

## S02 · 載入模板時清除 C 欄腳本 · 2026-12-23

使用者確認保留 N/A，只清除腳本內容。載入模板後，原有 C 欄保留 Script List 表頭、N/A 和空白格。沿用表格與確認對話框。已在 Chrome 驗證取消不變、確認後單筆及多行腳本都清空、複製 Jira 時沒有舊腳本。開啟上版檔仍保留原有腳本。設計稿 SHA-256 為 `C3F44ED1A5EDA1F1BED30C31062B32A1A2186CF75C4BE97C15289C87B199FC1F`。

## S05 · 輸出環境與審批訊息 v3.9 修訂版 · 2026-12-23

Codex 依 US-07、US-08、D38 及使用者 2026-12-23 的修訂，覆核 [S05 互動設計](release-tool-design.html#output)、[Farm 選單](screenshots/farm-defaults-v39.png) 與[審批訊息](screenshots/approval-message-v39.png)。PM 覆核 passed，使用者同日確認「採用修訂版，完成實作與測試」。正式頁面為 `app/index.html`。設計稿 SHA-256 為 `5A9BA183D8BF0332EACA68FA56339A8A13EA2F94891A0A352AE8D3D3B11B1D55`。

- 「輸出 → ① 預覽與複製」的 `.farm-heading` 和 `#outEnvs` 之間加入 `.farm-notes`，分三行編號，第一條依修訂顯示「S1沒有彩票」。沿用 `--err` 紅色，字重 700，字級 14 px，行高 21 px。Chrome 159、1440 × 1024、DPR 1 下，註記為 380 × 63 px，與標題列及清單各距 8 px。註記僅供閱讀，沒有新增圖檔或操作。
- 14 個環境預設勾選 10 個，FarmS1、DCS、DCS PCSO、Lotto PCSO 預設不勾。範例中有 13 個環境有內容，計數為 10 / 13。已核對逐列勾選、切換頁籤後保留選取、全選有內容的環境及取消全選。
- 「模板與審批訊息 → 步驟 2」沿用 `#tplApprove` 文字框。新版「請審批」共 13 行，第 7 行為「預計佈署時間 & 順序：Now」，第 8 行為 `{環境順序}`。已逐字比對換行和空格，並確認預覽和複製結果相同。「請開發檢查」維持原文。

## S05 · 2026-12-22 步驟 2 請審批

「模板與審批訊息」沿用原有文字框、預覽及複製按鈕。依使用者指定的 14 行文字修正「風險：」的重複冒號。已在 Chrome 比對[設計稿](release-tool-design.html#output)與正式頁面，確認預設文字、空行及複製結果。正式頁面重開舊檔時保留自訂訊息。HTML SHA-256 為 `8005EFB0C7A09A751C86952249771975B68993047F572DE5DA63776F8A4C4AA0`。

## S05 · 2026-12-22 更新 Jira 時補上問題連結

沿用「輸出 → ② Jira TRM建立」步驟 2 的共用清單、各張工單的「更新Jira內容」及狀態欄。修正舊版只重試建單關聯的行為。使用者按更新後，工具把步驟 2 的問題連結補到該張工單，保留原有關聯。欄位已更新但關聯中斷時，狀態欄提示核對後重試。早期只更新描述或欄位的紀錄保留作歷史參考。

已在 Chrome 驗證[互動設計](release-tool-design.html#output)與正式工具。設計稿用模擬單號預覽新增後的連結，正式工具以攔截請求驗證同一單號及重試。按鈕、欄位、版面與圖示沿用原設計。HTML SHA-256 為 `F382C8EB386F37AA6F55177E2050DD8F96D6C92D2508386071529C18ADCC44A2`。

## S02 · 2026-12-22 QA ReleaseTRM 的 C 欄換行

[互動設計](release-tool-design.html#releasetrm) 沿用 v3.8 畫面。C 欄按 Enter、Shift+Enter 或貼入多行腳本時，以半形逗號連接檔名。試算表內的多行儲存格不會拆成多筆 Job。已在 Chrome 核對設計稿及正式工具的編輯與 Jira 輸出，另驗證正式工具可修復舊檔中因換行消失而相連的 Farm 腳本。HTML SHA-256 為 `893A6F29EA4266961E492B4A2254C1EE7620412457995E34C73E0B89336FAE3A`。

## S05 · 2026-12-22 環境表輸出排序

使用者提供 FarmH1 範例並指定 DB 優先。沿用 v3.8 的畫面、按鈕及輸出格式，更新 [S05](release-tool-design.html#output) 的輸出資料順序。一般與獨立 Weblogic 模式都先列出同一 Farm 的所有 DB 區塊。兩類各自依排序數字排列，同值按群組首次出現順序。DB 與一般作業仍分開，同名 Weblogic 仍跨表合併。已在設計稿與正式工具核對預覽及兩種複製操作。此版 HTML SHA-256 為 `46420E0CAFBED19FCF85F476D10918B71BD6A51B4383770C1AF13391110D04D2`。

## 輸出 ① 全選有內容的環境 v3.8 · 2026-12-22

Codex 於 2026-12-22 依 D38、US-07 和使用者指定的勾選方式，覆核 [S05 互動設計](release-tool-design.html#output) 與 [Chrome 預覽](screenshots/farm-select-v38.png)，PM 覆核 passed。HTML SHA-256 為 `F74EF7E6324EEB7CC901491ECF489F2727207D0033C39579BD84B3FF79CCD7B0`。使用者同日確認「採用 v3.8，完成實作與測試」。

| S05「預覽與複製」操作 | 畫面與結果 |
| --- | --- |
| 查看「輸出環境（Farm）」標題旁的 `#selectAllContentFarms` | `#contentFarmCount` 顯示已選的有內容環境數及有內容環境總數。全選、部分選取、未選取各用原生核取方塊呈現。無內容時停用並顯示 0 / 0。 |
| 點標籤或按空白鍵 | 僅選取清單標記「有內容」的 Farm。已有的空白環境勾選會清除。保留排序並更新預覽，缺少 UAT 版號仍會阻擋複製。 |
| 取消全選或逐列修改 | 取消全選即清空選取，仍能逐列勾選。切換頁籤或重新顯示時，依當下內容重算狀態，保留使用者的選擇。 |

正式目標為 `app/index.html`。沿用原生 16 px 核取方塊與 `.badge.b-info`，標籤 13 px 藍字。Chrome 159、1440 × 960、DPR 1，標題列 380 × 32 px，操作區約 178 × 32 px，容許 2 CSS px 排版誤差。已檢查繁中、部分選取 3 / 13、全選 13 / 13、清空 0 / 13 及停用狀態。沒有新增圖檔或導覽，其他畫面沿用 v3.7。

## QA ReleaseTRM 的 F 欄計數 v3.7 · 2026-12-22

Codex 於 2026-12-22 依 US-03 與使用者指定的 F 欄計數，覆核 [S02 互動設計](release-tool-design.html?sit-review#releasetrm) 及[預覽](screenshots/rt-f-count-v37.png)，PM 覆核 passed。HTML SHA-256 為 `CFE404AB8AFE3193B2021C5065E372C9FD88E315F929648F224B25C07635B940`。使用者同日確認「採用 v3.7，完成實作與測試」。

S02 的 `#rtGrid` 表頭在「F SIT Latest #（自動）」旁加上 `#rtFCount`。每個有版號的 F 儲存格計 1 筆，多組版號取最後一個，重複 job 逐列計入。標黃或連線失敗但仍有版號的列計入，表頭、區段標題、空白與只有錯誤文字的列略過。沿用輸入、貼上、載入及清空後的統計更新流程。預覽顯示 4 筆，補填後 5 筆，清除一格回到 4 筆。全空顯示「共 0 筆」。

正式目標為 `app/index.html`。沿用 `.badge.b-info`、12 px 藍字與淺藍底。Chrome 159、1440 × 960、DPR 1，範例徽章約 54 × 20 px，表頭維持 36 px。相同資料和預設欄寬下允許 2 CSS px 誤差。繁中已校對，無新圖檔或導覽。其餘畫面延續 v3.6。

## SIT_UAT 的 E 欄版號差距 v3.6 · 2026-12-22

Codex 於 2026-12-22 依 US-03 及使用者指定的 SIT 版號比較方式，覆核 [S03 互動設計](release-tool-design.html#sit-gap) 與 [Chrome 預覽](screenshots/sit-gap-v36.png)，PM 覆核 passed。HTML SHA-256 為 `105CE48669401DCD2C1AE44BCA0B1390C99F07007CDC12A8BFD0BDF028F89D7D`。使用者同日確認「採用 v3.6，完成實作與測試」。

使用者確認 v3.6 後指定「SIT版本號差距如果等於0不顯示提示」。同版沿用一般儲存格，只顯示原版號。依此條件更新的 HTML SHA-256 為 `733456D57216A0C06C8649D857099BA14AD91C249D8D11F14FC653B199B2A799`。原預覽的三列（+5、+1、−1）維持相同畫面。

| US-03 操作 | S03 SIT_UAT 狀態與結果 |
| --- | --- |
| 滑鼠停在 E 欄 `[data-sit-version]` | 比對成功且版號不同時，原生提示依序列出本次 SIT 版號、UAT 已部署的 SIT 版號及帶方向的差距。範例為 #80、#75、+5 版。 |
| 查看結果 | 同版時無滑鼠提示、標黃、警告或連結。差距 1 到 4 版保留一般底色。差距達 5 版或倒退時，沿用原黃底和確認提醒。未檢查、查詢中、失敗或沒有版號時不顯示連結。 |
| 標黃列 → 開啟 SIT → 關閉新分頁回 S03 | `[data-sit-check] [data-open-sit]` 以設定中的 SIT Jenkins 網址及同列 D 欄組合連結，保留連續空格。網址無效時仍顯示警告，隱藏按鈕。只開啟 job 頁面。 |

正式目標為 `app/index.html`。沿用 `.btn.sm.primary` 的藍色 #0058C7 與白字，字級 12 px，按鈕約 66 × 32 px，警告下方留 4 px，取消陰影以免蓋到下一列。Chrome 159、1440 × 960、DPR 1。正式畫面與設計使用相同資料時，位置和尺寸容許 2 CSS px 誤差。繁中提示與連結名稱已校對。範例資料和測試網址僅供預覽，其他畫面沿用原版。

## QA 缺少對應列時新增機器 v3.5 · 2026-12-22

依使用者提供的 QA ReleaseTRM 黃色提示截圖，補上 US-03 與 FR-M2 之間的入口。Codex 於 2026-12-22 依功能主檔、US-03 情境 2 與本次需求覆核 [v3.5 HTML](release-tool-design.html#missing-machine)，PM 覆核 passed。使用者於同日確認「採用 v3.5，完成實作與測試」。HTML SHA-256 為 `EC37CBAC0A2C5CCBBA4D2D699D7979B50DD7BCB925BC1FA6BDF9316862F822DC`。v3.4 未變動的畫面沿用原紀錄。

| 需求與結果 | 畫面及操作 | 設計覆核 |
| --- | --- | --- |
| US-03 每筆缺漏均能定位或新增 | [S02 黃色提示](screenshots/machine-v35-warning.png) 的 `#rtCallouts`，每組按鈕屬於同一筆 QA 資料 | 定位保留。按「新增機器」或用 Enter 可直接核對該列。仍可在 S03 批次新增。 |
| FR-M2 沿用 QA，避免重複新增 | [S13 核對 SIT_UAT](screenshots/machine-v35-wizard.png) 的 `#machineForm` 第二步 | 帶入第 14 列的 DEV job、SIT job 和腳本，預填可修改的別稱。漏填 UAT job 會提示。取消回原按鈕，資料不變。 |
| FR-M2 完成及回復 | [S10 局部流程](screenshots/machine-v35-flow.png) → S02 → S13 → S02 或 S03 | 已試填一台機器、返回核對再完成。QA 維持 77 列，SIT_UAT 從 96 列增為 97 列，原提示消失。流程圖和示範資料只用於設計。 |

Chrome 159，1440 × 960、1280 × 800，DPR 1。正式目標為 `app/index.html`。沿用內嵌 `#i-plus` 16 px 和 `.btn.sm.cta`，綠色 #15803D 配白字，按鈕 92 × 32 px，字級 12 px，與定位相隔 8 px。長名稱可換行，鍵盤焦點沿用外框。繁中按鈕、提示、草稿確認及錯誤訊息已校對。相同視窗及資料下，按鈕位置與尺寸允許 2 CSS px 排版差，文字和焦點不得遮蔽。

## 機器維護 v3.4 · 2026-12-21

使用者於 2026-12-21 確認「採用 v3.4，完成實作與驗收」，隨後補充「Upload 填了 X 確實不能退版」。沿用確認版配置與欄位，X 使既有退版選項自動鎖定。已確認版本為 3945534，補正後 [HTML](release-tool-design.html#machine) SHA-256 為 `5EE7B54760307DEBDC9DEBDBB74C4570C7632360F36C5A3C96458F382CFB2656`。M1～M5 在 Chrome 兩種視窗下均通過[正式頁面驗收](../qa/machine-maintenance.md)。

| 調整 | 覆核畫面 | 預期及實際操作 |
| --- | --- | --- |
| M4 群組 | [S13 環境表](screenshots/machine-v34-env-upload.png)、[展開輸出群組](screenshots/machine-v34-change-upload.png) | 預帶目前環境最常用的群組，次數相同取先出現者，允許單台自訂。只瀏覽不會新增機器。 |
| M4、M5 Upload | [S14 明細](screenshots/machine-v34-detail-upload.png)、[S10 流程圖](screenshots/machine-v34-flow.png) | 可事先上傳存空白。不可事先上傳存 X，同時不支援退版。沿用 DB 與個別手動限制，保留舊有其他 Upload 文字。 |

按鈕沿用原框架，輸出群組的展開狀態以方向 SVG 和 aria-expanded 同步，Upload 使用原生選單。已校對範例、提示和欄名。v3.3 的中間檢查為 [預帶](screenshots/machine-v33-env.png)、[改群組](screenshots/machine-v33-change.png)、[流程](screenshots/machine-v33-flow.png)，由本版取代。

## 機器維護 v3.2 · 2026-12-21

需求為機器維護 v3。使用者已取消 TabSetting 匯入，總表直接從目前工作區讀取。設計來源 [release-tool-design.html](release-tool-design.html#machine)（SHA-256 `6F9BFCA359339DE59312530B107599DC04863DCC20C6F07571E7EE62C13055A7`）。PM 於 2026-12-21 以 Chrome、1440 × 960、DPR 1、1280 × 800 檢視操作與畫面，以下範圍 passed，使用者視覺確認 awaiting-user-confirmation。

| 需求與結果 | 畫面、元件與證據 | PM 覆核及修正 |
| --- | --- | --- |
| M1　指定位置插入並保留舊對應 | S02～04，#rowInsertMenu，[列選單](screenshots/machine-insert.png) | 三表各試上、下。SIT_UAT 插入兩列後原索引 1 變 3。自動捲動誤關選單已修正，重測通過。 |
| M2、M3　區段、腳本及欄位帶入 | S13，#machineForm，[QA](screenshots/machine-qa.png)、[SIT_UAT](screenshots/machine-sit.png) | 必填、N/A、腳本帶入、別稱修改、取消不寫入通過。 |
| M4　多機器及未填略過 | S13，#machineList、#machineEnvFields，[環境](screenshots/machine-env.png)、[完成](screenshots/machine-done.png) | 測試返回及跨表保留，2 表共 3 列。環境欄位排三欄並固定底部按鈕，重檢可見。 |
| M5　目前工作區的機器總表 | S14，#masterGrid，[環境對照](screenshots/machine-matrix.png)、[機器明細](screenshots/machine-detail.png) | 展開、搜尋、清除、無結果及返回原列均通過。1,001 筆新增後 1,004 筆。 |
| 導覽與回復 | S10，[機器維護流程](screenshots/machine-flow.png) | 設計專用流程圖串接 S02～04、S13、S14，不帶入產品。 |

正式目標為 app/index.html，沿用原 GED 標誌、Glassmorphism、Segoe UI／微軟正黑體、既有狀態色。S13 使用獨立頁面單一表單，寬度上限 1060 px，欄高至少 44 px，範例 13 px。S14 固定前 182、255 px 與表頭，明細在表內雙向捲動。列選單內嵌方向 SVG 19 px，鍵盤可開啟、切換及取消。藍色按鈕 #0756b9 配白字，範例 #42536a 配近白色，焦點框外留 2 px。變更字串已做繁中校對。相同視窗下對照邊界及焦點，以 2 CSS px 排版差為檢查線，欄位或操作不可遮蔽。設計使用去識別示例，無真實外部操作。

## S05｜生產上板通知訊息模板(TG)（2026-12-11）

頁籤 ⑤ 依 Jira 工單分組，每個 Farm 的通知右側有獨立複製按鈕。使用者確認草稿可先複製沒有連結的通知，並採用這版畫面。建單回傳後，即使操作者仍停留在 TG 頁籤，畫面也會帶入同一張 Jira 的網址。實測核對逐則複製的大小寫、空白、換行及網址，也測試重新載入上版檔、套用模板與流程圖入口。Chrome 在 1280、1440 px 驗證頁籤配置。設計 HTML SHA-256 為 `236cc7fcb94af40ab37b9e791d34fea8a45674ccecd6a7cf18cb59fbb727b92c`。[設計](screenshots/tg-farm-notices.png)、[本機 4173 畫面](../qa/screenshots/tg-farm-notices-product.png)

## S05｜移除單張工單的所有 Farm（2026-12-11）

「移除全部」採既有紅色實心按鈕，與方向提示相隔 8 px。點選後清空該單標籤，保留其他單的編排，仍勾選且可用的 Farm 依預覽順序回到左側。空清單及送出中停用按鈕。使用者已確認這版。Chrome 在 1280、1440 px 核對位置，1440 px 的設計與產品截圖一致。設計 HTML SHA-256 為 `542f160bebe03620412b8de28f7495747e3e6a07e2c05f2c13a63409683aff1b`。[設計](screenshots/jira-trm-clear-farms.png)、[產品](../qa/screenshots/jira-trm-clear-farms-product.png)

## S05、S10、S12｜建單、儲存與使用者流程圖（2026-12-11）

- 步驟 2 的新增問題連結按鈕位於標題右方 12 px。移除草稿入口採淡紅底，確認視窗以灰色「取消」保留資料，以紅色「移除草稿」執行刪除。來源空白時，對話框提供「前往填寫來源」及「仍然建立」。[新增問題連結](screenshots/jira-trm-add-link.png)、[移除草稿](screenshots/jira-trm-remove-draft.png)、[確認視窗](screenshots/jira-trm-cancel-remove.png)、[來源提示](screenshots/jira-trm-source-missing.png)
- 流程圖改由使用者的四個操作階段串連 12 個入口。每個數字位於同列卡片的中心高度。中間三段線在圓點上下各留 6 px。輸出頁籤依序加上 ①、➁、➂、④。設計審閱資料位於設計稿的 `#flow-review`。[使用者流程圖](screenshots/user-journey-flow.png)、[輸出頁籤](screenshots/output-tab-steps.png)
- 每張工單在「內容順序」旁標示「由左至右 →」，下方相鄰 Farm 之間各有一個箭頭。拖曳到箭頭會插在該箭頭右側的 Farm 之前，僅有一個 Farm 時省略間隔箭頭。使用者已確認此版本。[設計](screenshots/jira-trm-order-direction.png)、[已建單畫面](../qa/screenshots/jira-trm-order-issued-product.png)
- Chrome 在 800、1024、1280、1440 px 核對流程圖對齊與間距，並驗證取消移除及鍵盤操作。套用模板的資料驗收包括保留編排、清除單號，每次重新載入都產生新的草稿識別碼。設計 HTML 的 SHA-256 為 `346aa16532e7608c14e82fbd6908d32263b4b8a2ea39a9531fdc0a955e1f20b9`。

## S02／S12｜缺對應列定位與 Google Sheet 模板更新（2026-12-09）

- S02、US-03，`#rtCallouts` 裡的「定位第 N 列」沿用 32 px 高的小按鈕。按下後將 `#rtGrid` 的目標列捲進可視區，黃色底與 2 px 焦點框指向該列對應狀態。從 SIT_UAT 補上對應後，回到 S02 即移除相應的定位提示。
- S12、US-11，在 `#tplList` 的「Google Sheet 整包預設」加入 36 px 高的綠色「從 Google Sheet 更新」按鈕。更新中停用按鈕並顯示進度，成功後顯示更新日期，錯誤以既有訊息提示。設計稿以本機示範狀態呈現，產品透過既有匯入與儲存端點執行。
- Canonical SHA-256 `38AB6770F47B8E1583969BF00B1C18278028407E9F8762348452872A58B2CB64`。Chrome 1440×900 比對了警示按鈕、列焦點與模板按鈕。瀏覽器驗證見 `release-trm-missing-rows-journey.cjs` 和 `google-template-journey.cjs`。隔離服務另從真實試算表下載 77 列 ReleaseTRM、96 列 SIT_UAT、36 個環境表，核對本機模板檔並重新載入。

## S02／S04／S08／S12｜工作區 Jenkins 與環境設定（2026-12-07）

- US-01、US-06、US-09、D25、D26、D39。S02 的兩個網址欄位採 Text Field 與 `labeled-input` 格式，既有複製按鈕使用當下值。S02 的「儲存網址」與 S04 的「儲存設定」沿用產品主按鈕，使用者確認位置並指定藍色實心。 [Text Field](https://huangchiyu.com/Vibe-UI-Atlas/components/text-field/)
- PM 核對 S02 儲存兩個網址、S04 儲存當前分頁五項設定、S08／S12 儲存並還原所有環境與 DEV／SIT 欄位。環境模板資料沿用原值。正式 Jenkins 測試由本機服務唯讀執行，機器設定、工作區和憑證沿用 CEO 報告 v1.0 P3、L1 的本機資料規則。
- Canonical SHA-256 `1A6E3A5251E5E2A6C6B6B3D15FDEB8D19491AE1C75EE1468844C4F8A603FF5B1`。Chrome 1440×900 的設計與產品兩個儲存按鈕皆為 82×36 px、填色 `#0058C7`、白字。 [S02 設計](screenshots/release-trm-jenkins-urls.png) [S02 產品](../qa/screenshots/release-trm-jenkins-urls-product.png) [S04 設計](screenshots/environment-local-settings.png) [S04 產品](../qa/screenshots/environment-local-settings-product.png)
- `workspace-settings-journey.cjs` 驗證分欄 Jira 連結、網址格式錯誤、本機儲存與重開、分頁隔離、原模板值、另存模板及上版檔重新開啟。`uat-settings-journey.cjs` 驗證 UAT 預填、查詢保存與 96 列連結。API 與資料層測試核對設定、模板、上版檔的保存與讀回。169 項測試通過，typecheck 通過。瀏覽器使用隔離回應，未觸發真實 Jenkins。

## S03／S06｜UAT Jenkins 網址設定（2026-12-07）

- US-04：S03 缺少設定時跳出引導，選「前往設定」到 S06 的基底網址欄；選「稍後設定」或按 Escape 留在 S03。查詢成功後保存網址，再回 S03 使用同一基底開啟或複製 K 欄連結。沿用現有實心按鈕、對話框和輸入欄。
- `S03-uat-settings` 沿用 Atlas 的 Alert Dialog 與 `action-feedback` 的回復操作。視窗開啟時背景不可操作，按 Escape 回到原觸發位置，主按鈕直接聚焦 `#jBase`。 [Alert Dialog](https://huangchiyu.com/Vibe-UI-Atlas/components/alert-dialog/)
- PM 核對 US-04 與 S03、S06 的條件與行為，使用者於同日回覆「採用這版」。確認版 SHA-256 `B929603D1098B581A5C90D48195F51C2A857C8624771E0713E68E2F48EFA7843`，後續同步同一提示的入口，畫面維持已確認版本。 [設計預覽](screenshots/uat-settings-guide.png) [產品畫面](../qa/screenshots/uat-settings-guide-product.png)
- Chrome 1440×900 驗證引導、焦點、關閉、設定成功、96 列連結及複製、H 欄退版號、E 欄版本差距、推送預覽與模擬批次目標。查詢失敗、匯入及重開均保留已保存網址。HTTP 整合測試使用隔離的設定檔，涵蓋寫入失敗後保留原值。測試使用替身 Jenkins。

## S05／S12｜輸出空白行與 Popup 清晰度（2026-12-02）

- 獨立 Weblogic 去除 DB、面板、一般群組及不同 Farm 之間的分隔空行；保留 Jira 必要的逐行結構。一般模式沿用原間隔。
- S05b 內的複製按鈕與 footer 關閉按鈕皆採既有大型動作 128×44 px；列內容垂直置中，保留藍／紅實心。尺寸樣式只套本對話框與既有 large-actions footer。
- S12 原腳本輸入框使用白色半透明邊框，與白色列表無明顯區別。改用 #718096 邊框、#f8fbff 淡底、36 px 高、6 px 圓角；hover 為 #475569，focus 使用原藍色 3 px 外框與白底。未聚焦也可辨識輸入範圍，長檔名沿用單行輸入與內部捲動。
- Canonical SHA-256：`81346D5A6BEBBD9748746949FB68DD402CB0F0573DCD2EA7C952B537A6AD4B53`。產品／設計在 1440×900、1920×1080 實測尺寸及操作通過；已檢視未聚焦與聚焦、10 個環境的列表捲動及輸出預覽。範圍內無待修視覺項。[驗收與配對畫面](../qa/output-spacing-acceptance.md)。以下雜湊為歷史版本。

## S03｜E 欄版本差距與腳本環境按鈕（2026-12-02，版號規則已由 v3.6 更新）

- 使用者指定 E 欄黃色提示及非阻擋行為，並以最新 LGW 的 E=80／X=79 例子修正方向為 E−X；差值 ≥5 或 <1（含相同版本）才提示。沿用警示黃底、邊框與深色文字，版本保留在首行，提示文字在其下；tooltip 包含 X、E、差值與來源建置。工具列增加「檢查版本差距」供重新讀取。
- 讀取中／尚未檢查有文字狀態；讀取失敗直接顯示具體原因，取代只有「未完成檢查」。頁尾說明黃色不阻擋複製。沒有把此提醒加入既有缺漏統計或紅色阻擋。
- 使用者追加腳本環境按鈕實心三色：零選紅、部分黃、全選綠，沿用既有 `danger solid`／`warn solid`／`cta`；保留數量與無對應機器文字，不只依顏色辨識。確認勾選後立即重繪顏色。
- Canonical SHA-256：`AD1CAB4193066FB984ECFE66C1F30BD374FF17112F4C9E6E9ECBFDAE35082117`。已實際檢視 1920×1080 的產品／設計黃色儲存格與三色按鈕；沿用原表格、捲動及工具列版型。[驗收與畫面](../qa/sit-version-gap-acceptance.md)。

## S04／S05｜環境列上板選擇（2026-12-02）

- 使用者要求新增「此次需上板」及篩選，沿用既有表格與核取方塊，在列號後加入預設勾選欄；工具列新增「只看本次上板」，下方直接說明勾選且 SIT／M 有值的條件。灰階與計數同時涵蓋未勾選／無 SIT 版號，零結果可關閉篩選恢復全部。
- 新欄寬使用獨立 `incl` 鍵，原欄保留原索引，避免讀取舊檔時錯位。過濾後維持原始列索引，取消勾選會立即移出篩選結果；新增列時顯示全部。
- Canonical SHA-256：`1829D0E973EEC0F41442100C68EC17A2B2D496D80A75A22EF2E09A066B4E8501`。產品／設計 1920×1080 配對檢視與實際互動通過；沿用水平捲動，未新增視覺方向。[驗收與畫面](../qa/env-selection-acceptance.md)。

## S05｜同名 Weblogic 跨群組補正（2026-12-02）

- 前輪只在同一群組合併，使用者以 B2B CN／VN BO 截圖指出仍被拆開。本次在同一輸出環境內跨群組收集同名 Job；於名稱首次出現處輸出一次完整面板，保留每列版號；不同 Farm 不合併。
- 頁面提示明示「同一輸出環境內（可跨環境表與群組）」。沿用所有控制項及版型，依使用者具體錯誤修正，不新增視覺方向。
- Canonical SHA-256：`D7F70C21DB85951E03A3E6154B80921BDCAAD68B3A819C51DB7FDF92AACA96D5`。產品／設計 1920×1080 配對顯示 B2B 同名面板含 CN、VN 兩列及各自號碼，無範圍內待修差異。[驗收與畫面](../qa/output-cross-group-acceptance.md)。

## S05／S07｜輸出分組與匯入權限說明（2026-12-02）

- 使用者確認 Execute 與 Deployment 為相鄰兩行，移除中間空白行。獨立 Weblogic 按 Job 列實際 Weblogic／VN Weblogic 欄位值分面板；頁面提示及模式 tooltip 同步，不再描述按獨立標籤合併。沿用預覽與複製控制項，無新版型。
- Google Sheet 網址輸入框下補上「知道連結的所有人可檢視」權限說明，保留本機 xlsx 替代方式；由使用者明確指定文案，不操作其 Google 分享設定。
- Canonical SHA-256：`C13F64F85DF4D5FA3FD1C6A5FEDEECF8FDA78A16CF0B6AAA9DB328F6E90401E6`。產品／設計實際旅程和配對渲染通過；範圍內文字完整、無遮擋。產品保留可編輯 Wiki 模板，canonical 繼續使用原示範模板。
- [驗收及畫面](../qa/output-weblogic-acceptance.md)。以下雜湊屬歷史版本。

## S02／S07｜Jira 複製與 Google Sheet 網址匯入（2026-12-02）

- Jira 輸出不含來源 Jira 首列；一般列 A、D 為名稱＋DEV Jenkins 連結。A 有文字且 B～F 全空白（含空白字元）時用表頭語法，涵蓋 Else 及未來區段；F 由 E 計算，仍不輸出。複製提示列數與實際輸出一致。
- S07 選單增加「從 Google Sheet 網址匯入」，原固定來源更名「從模板表下載」。沿用既有對話框／輸入框，輸入自動聚焦；可貼上、Enter、取消，錯誤顯示在欄下並保留網址。匯入報告後才確認套用。
- Canonical SHA-256：`9BD0496E9C83FD34EB58B1F8DD691AF143104E607851FF1D9187D596E2224DDB`。產品／設計 1440／1920 實際操作與配對檢視通過；範圍內無溢出、遮擋或待修樣式。設計的報告使用示範資料；產品接後端。舊服務能力提示只屬產品。
- [驗收、限制及畫面](../qa/jira-google-import-acceptance.md)。以下雜湊保留歷史版本。

## S03／S09｜K 欄連結操作與推送按鈕尺寸（2026-12-02）

- 依使用者指定，K 欄長網址改為橫排的「開啟連結」「複製連結」，沿用 `.btn.sm.primary` 藍色與 `.btn.sm.copy` 綠色。開啟採原生新分頁連結，tooltip 保留完整網址；缺少有效 Job 時兩鈕停用。支援滑鼠、Enter／Space，複製成功／失敗沿用 toast。
- 推送對話框原本只有確認鈕有 big 類別，造成取消 36px、確認 44px。現在包含大型動作的推送 footer 全部採 128×44 px、相同內距與圓角；單列、批次同規則。DB 退版預覽與 H 同為 X。
- Canonical SHA-256：`0C28D4228CACA5B02C9D6539892A87D9568D31FD5C879209AE8EBABF26E4CA17`。依 impeccable 範圍內檢視產品／設計在 1440／1920 的實際畫面，K 欄雙鈕可見、32px 高，推送雙鈕實測均為 128×44px；保留設計稿專用的模擬選項與產品真實建置告知差異。無本次範圍待修項。[驗收及圖片](../qa/uat-link-actions-acceptance.md)。

## S03｜DB 免退版與舊服務提示（2026-12-02）

- DB 類列依別稱／SIT job／UAT job 的通用詞判斷，H 使用既有不退版記號 X，tooltip 說明不需退版、不查詢。環境表與輸出同步，舊數值不觸發 H＞G 紅標；不移除 DB 缺腳本／版號檢查。
- 非 DB 成功回應缺少上一筆欄位時，H 顯示「請重啟服務」，tooltip 與既有 toast 提醒保存及重啟，避免錯指 Jenkins 沒有歷史建置。正常回應與原本重試流程不變。
- Canonical SHA-256：`C2706E697220D70773A35CE81C31A0BBD00F04A8CD688953AC46151EE0613099`。沿用既有版型、字型與操作；實際檢視 1920×1080 產品／設計同資料配對，DB 為 X、一般列 H＝12，無範圍內待修視覺差異。[驗收與圖片](../qa/rollback-compatibility-acceptance.md)。

## S03｜H 高於 G 的欄位警示（2026-12-02）

- 使用者指定 H 退版號高於 G UAT No. 時，G 欄標紅。沿用 `#suGrid td.miss` 紅底／紅框／紅字，tooltip 列出 H、G 與原因，輸入框設定 `aria-invalid`，表下說明補上此條件；不改版型或操作流程。
- 按同列整數值比較，涵蓋舊推送紀錄、存檔的手動退版號與異步查詢完成；相等／H 較低不標紅，空白／非整數不當作 0 比較。G 空白且 SIT 有值仍沿用原警示。
- Canonical SHA-256：`D9E8A42F70D39EEC34917C1D88F61FE638586B858297B88F78DBE6EB662F3A0F`。產品／設計 1920×1080 同資料配對檢視及實際互動通過；依 impeccable 檢查顏色與可讀性，紅字對紅底對比 5.30:1，無待修項。[驗收與圖片](../qa/uat-version-warning-acceptance.md)。以下雜湊保留各次歷史版本。

## S03｜手動 UAT No. 取得退版號（2026-12-02）

- 依使用者「G 欄手動填寫有值以後，也要可以觸發」「先確認當前 UAT 最新版本，取上一個版本號」指示，沿用 G／H 欄及既有 S03 樣式。G 修改為非空值後失焦或按 Enter，讀取同列 UAT 最新兩筆建置，H 填入上一筆實際建置號；G 保留原手填值。
- H 依查詢狀態顯示「讀取中…」「讀取失敗」或號碼；提示文字包含失敗原因／Enter 重試，或本次查得的最新與上一筆號碼。修改／清空 G 即清除舊退版資料，過期回應不得覆寫。獨立存檔欄位不冒充推送紀錄；環境表與輸出同步帶入。
- 產品呼叫本機 API 讀取 Jenkins；canonical 僅用明確標示的模擬建置歷史演示相同互動。正常推送仍取觸發前最新號碼，且會取代手動查詢的退版號。
- Canonical SHA-256：`8B78F428FF84AC7A9EF974E94847A6CD923C1F7F670CC6ADF57D27B23AB8E3D3`。產品／設計以相同 fixture 操作 G，均顯示 G＝123、H＝298，並檢視 1920×1080 畫面；無新版型或新元件。
- [驗收紀錄及畫面](../qa/manual-rollback-acceptance.md)。以下章節雜湊保留各次歷史版本。

## S03｜DB 缺漏逐列判斷修正（2026-12-02）

- 依使用者截圖與「同一列分別檢查、未來新增 DB job 也適用」指示，修正資料判斷。每列以同名 SIT job 對應 QA ReleaseTRM；B／E 都空白且 C 空白或 N/A 時，不標 DB 缺漏。有版號缺腳本、有腳本缺 SIT 版號仍阻擋。
- `#suGrid`、`#onlyThis`、`#btnGaps`、`#btnPushAll` 與現有狀態樣式沿用；本次沒有新版型、文案或視覺設計。產品與 canonical 內的衍生資料、列狀態、篩選與缺漏計算同步修正。
- Canonical SHA-256：`496E6395D3AF01A341E769F368CA0FEF4DF98C14507EE87BC4F17DCE67CA99D5`。現行功能依 `functional-requirements.md` D41 補充條件；本次 GPT 以相同輸入實際操作產品與設計並檢視 1440×900 配對畫面，確認一列上版、空白列不報錯、真正缺漏仍可見。此為既有驗證規則的錯誤修復，沿用既有 S03 視覺核准。
- [驗收紀錄及配對圖片](../qa/db-gap-acceptance.md)。歷史 Header／S08 雜湊仍代表各次當時版本，不代表本次更新後檔案。

<a id="s01-header-v18"></a>

## S01 Header｜v1.8（2026-12-02）

**R1／R2 · owner：frontend**。在 `app/index.html` 的 Header 操作列末端放置原生連結。可見文字與可及名稱均為「上版服務與功能對照」，以可及性描述提示「在新分頁開啟」。沿用既有字型與 `.btn.primary`，新入口只用文字。連結預設白字藍底（對比 6.52:1），移入及按下時使用深藍底（8.18:1）。去底線與移入樣式僅套用於 Header 連結。

| 畫面／定位 | 處理 | 實作與驗收 |
| --- | --- | --- |
| S01 `#header-service-reference` | 保留 | 接在 `[data-act=import]` 後面，只出現一次。保留 canonical 的完整 `href`（含查詢字串）、`target="_blank"` 與 `rel="noopener noreferrer"`。Tab 依畫面順序聚焦，Enter 啟用，Shift+Tab 可回到匯入。 |
| S01 `#fileName`、`#fileState`、`#dot`、`[data-act=open]`、`[data-act=save]`、`[data-act=import]` | 保留 | 檔名可編輯，狀態可讀。開啟舊檔、儲存、匯入 Google Sheet 仍各自可用。開啟與儲存沿用 D39／S08 v1.7，包括單一關鍵字選單、固定 version history 及同名確認。 |
| S01 `#fileName` 的示例檔名、`#fileState` 的示例狀態 | 替換 | frontend 接上目前檔名與真實的未儲存狀態，保留控制項。Lark 目標是使用者指定的正式網址，照原值交付。 |
| S10 `#historyReview[data-design-only="true"]` | 移除 | 顯示「設計說明｜不納入產品」的區塊供審閱。QA 在產品確認已排除該區塊，並確認 Header 的四個正式操作都可使用。 |

空白工作區、已儲存或未儲存時都可查閱對照表。新分頁處理載入、成功、網路錯誤與 Lark 權限不足；使用者可以在該頁重試，或關閉分頁返回原本的編輯位置。本機工具無須顯示載入或成功訊息。此連結不啟動存檔流程，也不涉及 US-10 雲端存送。

### 設計實測與版本

- Edge 158.0.4370.45，1440×900 與 1280×800，裝置縮放因子 1。兩個寬度下，唯一連結都在操作列末端，無重疊。實測與「儲存」同為 13px／600、行高 19.5px、按鈕高 36px、水平內距 14px；與匯入按鈕相距 12px。Tab 聚焦後有 3px 藍色外框。可及性樹辨識為具名連結，尚未實測螢幕閱讀器朗讀。[1280×56 焦點截圖](screenshots/header-reference-link-v1.png)
- Playwright 在瀏覽器 context 層攔截 HTTP(S)。點擊與 Enter 各新增一個分頁，每次都只攔截到以下完整網址，兩次的 `window.opener` 均為 `null`。`https://igxy0zaeo1r.sg.larksuite.com/wiki/DTv4w1WeWiAVfxkZ7IXlXIV4gOh?from=from_copylink`
- 關閉新分頁後，原頁網址與載入時間戳相同，欄位仍為 `S01-未儲存編輯.gedrel`，標示仍為「未儲存的變更」，且可繼續輸入。這次使用設計稿的記憶體資料與本機攔截回應。產品比對、產品操作及版本綁定交叉審查待 runner 驗證。
- R4 產物用途為 `header-reference-link`。本版 [canonical HTML](release-tool-design.html) 的 SHA-256 為 `386DB22AFF910722E6CF1D7F9C26FAA4EF97746D5230D5A320E8CBB1631691F8`，上述 PNG 為 `93D8C6AE7CF8C7B62551688208E0605F50F12866C0B10CF6BB75339D1FC0FABC`。Release 以交付版本的實際位元組登錄產物與依賴，並執行保留檢查。

### 主專案整合與驗收來源

2026-12-02 使用者要求由 GPT 接手收尾。上述 `386DB22A…` 為隔離分支已審設計的歷史雜湊；主專案原有實心操作鈕與其他修改均保留，因此現行完整 HTML 位元組不同，並非回退已審入口。新增連結的完整網址、原生新分頁、樣式與鍵盤規則均沿用。現行工作區來源雜湊見 `docs/ai-team/qa/header-main-results.json`，證據保留清單見 `docs/ai-team/artifacts.json`；主專案新版產品與 canonical 畫面比較、D39 回歸及驗證範圍見 [D40 驗收紀錄](../qa/header-reference-link-acceptance.md)。

上方設計階段「待 runner」為當時狀態；隔離產品及視覺交檢其後已通過。文件、產物與主專案最終驗證由本對話 GPT 完成，不將此收尾冒稱為原 runner 的跨模型結案。

## v1.1 風格基線

| 項目 | 內容 |
| --- | --- |
| 需求／計畫 | `request-prompt.md` v0.3、`functional-requirements.md` v0.2、`user-stories.md` |
| HTML | `docs/ai-team/design/release-tool-design.html` v1.1，雜湊 `DA4F833B8E0AC572` |
| 確認 | 使用者 2026-12-01「這個版本可以」；範圍＝全部畫面 S01～S12 |
| 目標框架 | 本機 Node 服務＋瀏覽器 TypeScript／vanilla HTML；視覺對照確認稿，不另建主題 |
| 渲染證據 | `screenshots/v11-*.png`，1440×900，Edge |
| PM 覆蓋 | `README.md` §3，v1.1 passed |
| 產品路徑 | `app/index.html`（確認稿）、`app/assets/ged-mark.svg` |
| 表格元件 | vanilla `table.grid`＋contenteditable＋純文字貼上（T1 決議；排除 Handsontable） |
| 字體 | Segoe UI／PingFang TC／Microsoft JhengHei 14px／1.5；等寬 Cascadia Mono |
| 色票 | 見 `../ui-ux-spec.md`；實心主鈕 `#0058C7`、CTA `#15803D`、列高 32px、表頭 36px |
| 圖示 | SVG sprite（`#i-folder` 等）＋ GED 標誌 SVG |
| 文案 | 確認稿既有繁中；`speak-human-tw` 已於設計階段檢查 |
| 動效 | 0.12–0.18s；`prefers-reduced-motion`／`prefers-reduced-transparency` 後備 |
| 保真 | 殼層磨砂＋極光、表格不透明、焦點 3px `#0058C7`；允許 OS 字型微差，不允許列高／主色／防誤觸鈕面積偏離 |

畫面錨點、需求對照與狀態清單以確認稿 `data-screen`／`data-requirement` 與 `README.md` PM 表為準。

## v1.2｜D39 S08 檔案 Popup（2026-12-02）

- 狀態：**awaiting-user-confirmation**；產品 UI/API 尚未實作。
- HTML：`release-tool-design.html`，SHA-256 `257014842FCB33013877ADA5F248D702B9F1A065855126F28FE79F4E1E22FBCB`。
- 需求：US-09／functional-requirements.md D39（2026-12-02）；原 v1.1 核准僅沿用未變更區域。
- PM 覆核：本會話 PM 角色，2026-12-02，**passed**（設計覆蓋）；已實際檢視下列渲染與互動，尚非產品驗收。

| 需求／預期結果 | 畫面／物件 | 渲染證據（screenshots/） | 檢查結果 |
| --- | --- | --- | --- |
| 三種操作固定目錄 | S08-open/save/overwrite `.history-location` | v12-S08-open.png、v12-S08-save.png、v12-S08-overwrite.png | 已覆蓋；真實目錄邊界待後端測試 |
| 下拉選取後按開啟 | S08-open #historySelect/#historyOpen | v12-S08-selected.png | 選取不變更 Header，按鈕啟用 |
| 未存檔防遺失 | S08-discard | v12-S08-discard.png | 先確認；返回／取消保留目前檔名 |
| 副檔名位於輸入框右側 | S08-save #saveName/.history-name>span | v12-S08-save.png、v12-S08-save-1280.png | input 無副檔名，完整檔名貼上不重複附加，長名不碰 suffix |
| 同名覆蓋與返回修改 | S08-overwrite #historyBack/#historySave | v12-S08-overwrite.png | 顯示完整檔名，安全初始焦點，返回保留名稱，確認後更新已存狀態 |
| 空／載入／清單錯誤／無結果 | S08-open #historyStatus | v12-S08-empty/loading/error/no-results.png（四個檔） | 停用開啟，重新整理恢復 |
| 名稱無效／寫入失敗／檔案損毀 | S08-save/open #fileError | v12-S08-name-error.png、v12-S08-save-failure.png、v12-S08-open-failure.png | 持續可見錯誤，保留目前檔名 |
| 進出與回復路徑 | #historyReview/#historyFlow | v12-S08-flow.png | 節點可點，取消／Escape／錯誤恢復文字可見 |

- 互動驗證：Playwright Chromium，1440×900 與 1280×800、scale css；一次完整 run-code 28 項斷言通過，含取消、焦點循環、Escape 回觸發點與模擬讀寫結果。所有讀寫均是設計記憶體模擬，未寫入 .gedrel。
- Designer／Taste：主操作、層級、欄位及 suffix 位置、焦點與 SVG 邊界在實際圖像中可讀，未發現本範圍必改視覺問題。S08 共用調整計數 0/3（本次初版設計；未進行審後美化）。
- 尺寸／資產／文字及 keep/replace/exclude 契約見 ui-ux-spec.md D39。工程在相同 viewport 對照，欄位／modal 寬高與內距容許 1 CSS px 計算誤差；字型反鋸齒差異可接受，省略狀態或改變文字／流程不可接受。
- 限制：舊全頁其他未驗收功能不在本輪；真實磁碟、備份、競態／API、產品設計比對與實際保存後重開旅程待使用者確認後完成。提供預覽不代表這些完成。

## v1.3｜依使用者修正合併儲存（2026-12-02）

- 需求補充：使用者要求移除 Header「另存新檔」，行為併入「儲存」，並再次明確指定 Popup 標題改為「儲存」。
- Canonical HTML：release-tool-design.html；SHA-256 `E44039A9E5F75F29A6171F1B3E33389C8F63D7727B3A139ED8FB809734888429`。狀態 awaiting-user-confirmation，取代 v1.2 待確認稿。
- PM 重新覆核：passed。Header 已移除另存，唯一儲存 Popup 可修改名稱；新名稱建立、同名確認；開啟及其餘狀態沿用同版需求。不存在功能刪減。
- 30 項設計互動斷言通過，包含 Header 沒有「另存新檔」、Popup 名稱為「儲存」，以及 v1.2 原 28 項旅程；非真實產品磁碟驗收。
- 同版截圖：screenshots/v13-S01-header.png、v13-S08-open.png、v13-S08-save.png、v13-S08-overwrite.png，其他必要狀態使用同名 v13-S08-*。
- 文案／Taste 已重新檢查 Header、儲存、流程節點及狀態訊息；樣式未重設。S08 調整 ledger 1/3（使用者要求合併按鈕／標題，保守計入）。其餘視覺尺寸及 keep/replace/exclude 沿用前節。
- 色彩計算：主文 18.04:1，位置輔助文 6.61:1，其他輔助文 7.30:1，disabled 6.15:1，藍底白字 6.52:1、hover 8.18:1，取消紅底白字 6.47:1，棕底白字 7.55:1，錯誤 8.01:1，未存提示 7.79:1；欄位邊線對白底 4.02:1。均超過本範圍文字 4.5:1／邊界 3:1 門檻。

## v1.4｜儲存時即時偵測同名（2026-12-02，現行待確認版本）

- 使用者補充「儲存的檔案同偵測也要有」，依前後文解讀為同名偵測：輸入時顯示完整既有檔名及「儲存時會再確認是否覆蓋」；新名稱清除提示，大小寫差異視為同名。按儲存後仍先確認，不直接覆蓋。
- HTML SHA-256 `C9872B714ACE24A4E172ABD48D35283401186CFF2A6D4A0113F3ADD0BD94819A`。PM 覆核 passed；狀態 awaiting-user-confirmation。v1.2/v1.3 不再作為新實作基線。
- Playwright 33 項設計斷言通過（包含即時同名、改名清除、大小寫檢查）；最新證據為 screenshots/v14-S08-*，Header 為 v14-S01-header.png。僅設計模擬，真實磁碟驗收仍待 UI 接線。
- 已重看 v14 儲存渲染，標題「儲存」、副檔名外置、黃色同名提示、取消／儲存可見，文字與欄位無重疊。speak-human-tw 已覆核新提示。共用 ledger 2/3（使用者要求同名可見提示）。
- 工程契約補充：開啟儲存 Popup 後讀取目錄清單；輸入時即時比對名稱。清單讀取失敗顯示可重試狀態；真正寫入仍由伺服器重新檢查，預設不允許覆蓋，回傳 FILE_EXISTS 才進確認。

## v1.5｜檔名快速選單（2026-12-02，現行待確認版本）

- 使用者要求：儲存名稱輸入框下方列出 version history 的檔案選項，點選直接修改輸入框文字，仍可手動改名。同名提示及覆蓋確認保留。
- Canonical HTML SHA-256 `6F8B5895F80C1B5007F15BD0BA92A383BE38A8902600CFEF7C45E67BDF02E659`；PM 新需求覆核 passed。使用者尚未確認此可見版本，不得沿用 v1.4 為已確認。
- 對應 #saveName（autocomplete／combobox）、#historySuggestions（listbox，max-height 156px）、#suggestionStatus、#nameConflict；點選只填入 stem，不開檔、不儲存；可自行輸入新名稱，方向鍵／Enter 選取，Escape 收合選單，再按 Escape 關 Popup。
- 元件：Atlas autocomplete（https://huangchiyu.com/Vibe-UI-Atlas/components/autocomplete/，2026-12-02 已讀）→ 本機 catalog picker-range，保留自由輸入與零結果契約，不使用限制既有值的 combobox 語意。Web ARIA 仍以 combobox 呈現自動完成，aria-autocomplete=list。
- QA：37 項設計斷言通過（含滑鼠帶入、不立即保存、繼續改名、鍵盤帶入、原 33 項）。圖片 v15-S08-suggestions.png／v15-S08-save.png／v15-S08-overwrite.png 等；Designer 已查看完整選單、固定副檔名與同名提示，無重疊。speak-human-tw 已檢查新增提示，主色與可讀性沿用 v1.4。
- 此為使用者新增功能範圍，保守計入同位置 ledger 第 3/3 次；後續不進行自主美化。必要功能修正／使用者新要求以其授權及實際問題處理，不能用新 ID 重置美化次數。
- 工程沿用前節尺寸、圖示、焦點及 keep/replace/exclude；候選檔名必須來自真實目錄 API，所有示範資料與狀態工具排除。

## v1.6｜已確認，直接實作（2026-12-02）

- 使用者確認：「快速選單寬度與輸入框同寬，可以直接實作」。本指示授權精確寬度修正及產品實作，不再重複詢問。
- HTML SHA-256 `4B502ACA699E578EAEAAE4D522A034602438EB723C0284BDCA2F13614329C614`；status **confirmed**。同一 CSS Grid 第一欄容納 input 與 listbox，suffix 位於第二欄，確保同寬／同左緣。
- PM 覆核 passed；本次只改指定寬度，v1.5 37 項互動證據適用未改行為。Playwright 已量測寬度／左緣相等並留圖 screenshots/v16-S08-suggestions.png；此為使用者明確要求的修正，不進行額外自主美化。
- Canonical 實作目標：app/index.html；API src/server/index.ts 接 versionHistory.ts；不帶入任何 historyDemo 或設計工具。下個階段執行實際新增→重開→更新／另名→同名取消／覆蓋與失敗恢復。

## v1.7｜關鍵字下拉選單，依使用者指示直接替換

- 指示：「開啟舊檔畫面，輸入框移除，下拉選單改為關鍵字下拉選單用這個取代即可」。承接已授權的直接實作，不重開風格或例行核准。
- PM 覆核：保留單一選檔、關鍵字篩選、明確開啟、未儲存內容保護及空／載入／錯誤／無結果；移除獨立 #historySearch。設計 6 項互動檢查通過，實際查看 v17-S08-keyword-open.png。
- Canonical hash `80491154707A3AE56D626520DF46501BDA437B81A435D1154112A648B41E4C3E`；S08-open #historySelect 為 editable combobox，#historyOptions 為 listbox，#historyToggle 使用 SVG #i-history-chevron。沿用既有搜尋型 combobox 元件契約與色票，不新增視覺方向。
- 選單寬 542 CSS px、輸入高 44px、選項至少 44px、最大清單高 156px；關鍵字大小寫不拘，修改選定值即取消選取，必須再選檔才啟用開啟。方向鍵／Enter 選取，Escape 先收合、再關視窗。
- 文案已以 speak-human-tw 檢查；同位置 Taste ledger 維持 3/3，本次是使用者明確新增指示，沒有自主美化。disabled 主鈕排除 hover 覆寫，保留可讀對比。
- Designer 使用 impeccable 檢查產品對照、控制項與列表對齊、主次操作、SVG、焦點及錯誤回復。必改清單及回驗見 qa/history-acceptance.md；不以設計模擬取代真實磁碟驗收。
- v1.2～v1.4 以上歷史段落中的截圖名稱屬已退休版本，復原來源為本地 Git `1e5ba38:docs/ai-team/design/screenshots/<檔名>`，不再指向現行檔案。
# S05 Jira TRM建立 · 2026-12-10

互動稿位於 [輸出頁籤](release-tool-design.html#jira-trm)。初版建單與建立後截圖以 Chrome、1440 × 1000、DPR 1、繁體中文拍攝。初版截圖可從本機 Git `a4f5886:docs/ai-team/design/screenshots/` 取得（`jira-trm-draft.png`、`jira-trm-linked.png`）。

| 操作 | 畫面與驗收條件 |
| --- | --- |
| 選擇輸出 | `#otab-trm` 位於「預覽與複製」右方。所有工單共用這頁的單選格式，切換後依各單順序重新產生 Jira Wiki。 |
| 分單與編排 | `#trmPalette` 讀取預覽已勾選的 Farm。`#trmCards` 支援新增、拖入、重排、移除標籤及鍵盤操作。標題依標籤順序產生，可自行覆寫。 |
| 建立 | 每張單各自送出。正式類型為 PRD Release Ticket，測試類型為 SIT Release Ticket。模塊固定 GED.LGS，Environment 固定 PROD。Deployment Time 使用台北時間，正式單必須提供關聯單號。來源網址解析成單號，用向外的 Relates 建立關聯。 |
| 更新 | 成功後以單號顯示連結，按鈕切換為「更新Jira內容」。後續只更新對應工單的描述。畫面保留建單時的欄位供核對。 |
| 恢復與失敗 | 空白草稿停用送出。無內容、缺少 UAT No.、無效單號或缺少必填欄位時顯示原因並保留草稿。正式版將分單配置與已回傳的單號保存於上版檔。 |

左欄寬 180–240 px，兩欄間距 16 px。1040 px 以下改為上下排列。輸入框高 40 px。設計頁「畫面流程」收錄操作路徑。正式畫面沿用欄位、卡片及拖曳元件，單號與連結改由 Jira 提供，設計示範回應僅供預覽。

PM 已用兩張草稿核對需求。瀏覽器實測兩種格式逐字對照原輸出、拖曳與鍵盤排序、來源網址、UAT 缺值阻擋、正式與測試分單、建立後更新同一單號。設計截圖已檢視，1100 px 寬度工單卡片無橫向溢出。文案已覆核。S05-trm 為初稿，視覺調整次數 0/3。

## S05 Jira TRM建立 v2 · 共用問題連結

依 2026-12-10 的補充需求，步驟 2 集中設定所有新工單的問題連結。可增刪多筆，網址與單號會合併為同一個關聯。步驟 3 維護各單的類型、標題、Deployment Time 與 Farm 順序。成功後按更新只送出描述；先前失敗的關聯可在同一單補齊。此版本取代 v1 的逐單來源欄位。

PM 已以兩張不同類型的工單驗證共用同一組關聯、更新後單號相同。新版 HTML SHA-256 為 `b9c37cafbed1aeb4d041897884cacb7f73268664e8f9e9555c3d0060c5610ca3`。瀏覽器截圖為 Chrome、1440 × 1160、DPR 1：[建立](screenshots/jira-trm-v2-draft.png)、[更新](screenshots/jira-trm-v2-linked.png)。原位置的視覺風格沿用 v1，這次調整來自需求變更。

使用者檢視 v2 後指定「已勾選的 Farm 顯示標籤順序要與預覽與複製相同」。產品與設計稿共用各自預覽頁的排序函式，設計稿目前 SHA-256 為 `8929a25c54d12b05407786ce50924b22a26a3e7e35205e16b7a8300cfc4d79e4`。

產品瀏覽器驗收涵蓋預覽的數字排序、拖曳與取消勾選，並核對單內排列獨立保存。兩張示範工單採 PRD、SIT 類型，帶入兩筆相同的共用連結。模擬關聯失敗後，重開資料仍更新原單，成功後再更新只送描述。已對照產品與設計的頁籤、三個步驟、欄位與建單後狀態，未發現必須修正的視覺差異。[產品截圖](../qa/screenshots/jira-trm-product.png)、[操作驗證](../../../tests/browser/jira-trm-journey.cjs)
## S05 Jira TRM建立 · 共用標題後綴名稱

步驟 3 在「新增 Jira 工單區塊」旁設置「共用標題後綴名稱」。每張草稿的標題末端顯示共用文字，留空時顯示佔位提示。建單送出當下的完整標題，上版檔記錄共用值與各張草稿原有的文字。已建立的工單顯示建單時的標題。[設計畫面](screenshots/jira-trm-shared-title.png)、[產品畫面](../qa/screenshots/jira-trm-shared-title-product.png)

### 2026-12-11 · 步驟 3 的共用欄位與待分配 Farm

US-07-TRM 的本次設計調整位於 `#trmTitleSuffix` 與 `#trmPalette`。標籤與輸入框沿用 Text Field（`labeled-input`）及既有鍵盤焦點樣式。共用欄位視覺調整 1/3，將標籤與輸入框一起設置在工具列的淡藍底區塊中。左欄沿用現有可點選及拖曳的 Farm 標籤，按右側所有工單的內容順序清單計算剩餘項目。

PM 核對兩項需求後，使用者看過[步驟 3 截圖](screenshots/jira-trm-allocation.png)，確認「採用這版，套用到正式頁面」。確認稿 SHA-256 為 `bec8d71257798e75ae144b462d3b81585ec18a5da392f80d8cddb6b030a94a72`。正式頁面沿用相同元件 ID、文字與握把 SVG。區塊最寬 460 px，輸入框高 40 px，左側藍線寬 4 px。可操作標籤沿用 Chip，操作為加入、排序、移動與移除。[Text Field](https://huangchiyu.com/Vibe-UI-Atlas/components/text-field/)、[Chip](https://huangchiyu.com/Vibe-UI-Atlas/components/chip/)

設計稿已於 Chrome 驗證 1280、1440 px 兩種寬度、鍵盤焦點與草稿後綴連動。依使用者範例將 FarmH1、FarmS2 加入工單後，左側立即隱藏，其他 Farm 依預覽順序顯示。另已操作跨單移動、刪除草稿、移除最後一個標籤、取消勾選及兩種空清單狀態。新增提示「勾選的 Farm 已全部加入工單。」已完成繁中校對。

同日新增的[已建單編輯畫面](screenshots/jira-trm-edit-issued.png)經使用者確認「套用到正式頁面」。在原工單修改 Farm、自訂標題或時間後，由「更新Jira內容」將標題、部署時間和描述一起送出。草稿與已建單共用原生日期時間輸入框。設計稿已實測點選標籤、日期文字、空白處與日曆圖示，均開啟原生日曆，且更新後的示範單號可查閱新值。SHA-256 為 `fd67896247d332c26fa28b22d618e014a9e21c3c05ab8641f6232dc67192e5a4`。

依後續指示，新增工單時預填台北當下日期與時間，建立及更新皆要求標題和時間有值。正式頁面的[工單編排截圖](../qa/screenshots/jira-trm-allocation-product.png)與確認稿在相同資料、尺寸下相符。[已建單畫面](../qa/screenshots/jira-trm-edit-issued-product.png)已核對可編輯欄位、按鈕與原單號。Chrome 實測通過空白標題及時間攔截、台北午夜前後預填、日曆、舊檔與失敗後重試。
## S02、S06 · SIT 建置版號與獨立帳號（2026-12-16）

US-01 的局部調整沿用 Glassmorphism。S06 的 UAT 帳號保留原設定，SIT 卡片另存本機網址、帳號及 Token。S02 的 `#rtSitBase` 顯示同一網址。設定頁與上版表的關係見設計稿流程頁。規劃依據沿用 CEO 策略與風險報告 v1.0 的本機工具與憑證處理範圍。

S02 的 `#rtSitReview` 在表格上方使用既有的 `.callout.warn`，對應 Atlas 的 Alert 與元件庫 `feedback-and-recovery`。查得差異才顯示黃色提示，列號從 A2 的 2 起算。F 格沿用 `.sit-gap` 黃底並在原值下方顯示 SIT 實際版號。不在該處要求確認或改變導覽焦點。S06 的 `#sitCredTitle` 卡片沿用 UAT 表單的輸入與按鈕，寬度上限 760 px。[Atlas Alert](https://huangchiyu.com/Vibe-UI-Atlas/components/alert/)

可開啟 `release-tool-design.html?sit-review` 檢視範例。Chrome 已核對 F4 比最新號小、F5 相同、F6 比最新號大，並操作儲存 SIT 網址後回到 QA ReleaseTRM 核對欄位。以下為模擬資料的設計預覽。[S02 版號提醒](screenshots/rt-sit-latest-warning.png)、[S06 連線設定](screenshots/rt-sit-credentials.png)
S06 的 SIT 卡片也提供獨立的「測試用 SIT job 名稱」及「讀取最新建置號」。測試與 F 欄使用同一組已儲存的 SIT 連線。
依使用者指定的 UAT 排版，SIT 網址與測試 job 並排於「讀取最新建置號」下方，帳號與 Token 維持在卡片上方。
E 有值但 F 空白或 SIT 讀取失敗時，欄內使用既有紅色 `.miss` 顯示原因，上方獨立計數。範例 F7 讀不到建置號，F8 無法從 E 取得版號。
使用者確認「採用這版，完成正式畫面」，並指定 DEV、SIT 均預設為 `https://dev-jenkins01.tc168.cloud/`。
使用者補充 B 有值而 E 空白也要提示。沿用已確認的紅色缺漏樣式，摘要標示 E 的實際位置，範例為 E9。F 格保留「請補 E 欄 SIT 版號」供讀取原因。
