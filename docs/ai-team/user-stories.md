# User Stories — GED 上版工具（Jira Wiki Markup）

首版 v0.1（2026-11-18），2026-12-30 補充 US-13。各 Story 的規則皆於正文寫完整，條件式需求另見 `functional-requirements.md`。

```
h1. US-07-PROD｜檢查 TRM 版本號
----
h1. User Story
* *As a* 上版人員
* *I want* 從輸出第 ⑦ 頁籤檢查第 ② 頁籤已建立的 TRM 工單
* *So that* 我可以直接到 Jira 補齊漏填的 PROD BUILD #，再確認最新內容
----
h1. Criteria
* 逐張讀取 Jira 當下的工單描述。每張工單只顯示一次單號，底下列出所有 PROD BUILD # 空白的 SubSystem。同列 Remark # 為 skip 時略過。
* 例如 VN02-A、VN02-B 的 LGW 部署各報一筆，兩列標 skip 的 H5 不報。重查能反映在 Jira 補填的結果。
* 無單、讀取中、全部填妥、漏填或無法檢查都可區分。工單維持原狀。
* 在輸出的其他頁籤也能從第 ⑦ 頁籤閃爍的底色和待查張數得知還有工單需要檢查。
* 我可以複製一張工單的補填通知，附單號連結及缺漏項目，也能為其中一個 Job 複製重跑通知。例如 Deployment S2-LGS-VN02-A Start 下的項目顯示為「[S2-LGS-VN02-A] TCG LGW VN02-A Deploy」。沒有區段時只列 Job 名稱。訊息由我自行送出。
----

h1. US-04-RGS｜SIT_UAT 目錄型 Job 與設定頁
----
h1. User Story
* *As a* 上版人員
* *I want* 依 F 欄的 Job 路徑查詢及推送 UAT
* *So that* 我能核對 Upload、Deployment 和退版號
----
h1. Criteria
h2. 讀取
* F 不含斜線就沿用原流程。目錄路徑以斜線分層，有分號時先讀 Upload，再讀 Deployment。
* 設定的測試名稱和「依照當前UAT版本號填寫」使用同一格式，兩者都不觸發建置。
h2. 推送
* 目錄型 Job 的 C 別稱可留白，使用 D 的 SIT job 辨識該列。一般 Job 仍須填別稱。
* 確認單列或全部推送後，用 D 的 SIT job 和 E 的 SIT 版號觸發 Upload。需要 Deployment 時，等 Upload 成功再傳其實際建置號。
* G 依序顯示一或兩個版號。H 只取 Upload 當前建置的前一筆。失敗不改原值。
----
h1. Acceptance Criteria
*Scenario 1*　Upload 前兩筆為 12 和 9，Deployment 最新為 3。填寫後 G 為 12;3，H 為 9。

*Scenario 2*　僅 Upload 的列送出 SIT 54，取得 12 後 G 為 12，H 仍為 9，沒有第二次推送。

*Scenario 3*　批次推送中某列 Upload 失敗，該列不送 Deployment，下一列繼續。
----
h1. Questions
* Q1（PM／BA）限定模板名稱嗎？依每列 F 的斜線判斷。
* Q2（工程）如何避免誤用其他人的建置？追蹤本次佇列項目。
* Q3（QA／UX）查無上一筆怎麼辦？填寫當前版號時保留 G 的最新結果，H 留白。
----
h1. US-13｜用 OpenVPN 分享 GED 上版工具
----
h1. User Story
* *As a* 受邀的上版同事
* *I want* 用主機的 VPN 網址開啟 GED
* *So that* 團隊能共用上版檔和模板，各自編輯、儲存與輸出。
----
h1. Criteria
h2. 啟動與登入
* 主機雙擊啟動.bat，連上 OpenVPN 並成功監聽時，在同一視窗取得本次分享網址、帳號與密碼。需要只在本機使用時，可執行啟動.bat --local 或 npm start。
h2. 共用範圍
* 可讀寫主機的上版檔和模板，沿用覆蓋確認、備份及模板版本檢查。已開網頁不即時合併變動。
* 不得使用主機帳號、讀寫設定、叫出檔案總管或讓主機連線外部服務。
----
h1. Acceptance
h2. Scenario 1
* Given 主機已啟動分享
* When 同網段同事用該次帳密登入並儲存
* Then 另一瀏覽器能重新開啟同一份資料並預覽、複製輸出。
h2. Scenario 2
* Given 同事已登入
* When 直接要求讀取 Jenkins 或操作 Jira
* Then 主機拒絕且不呼叫外部系統。
----
h1. Questions
* Q1（SA／BA、PM）共用哪些資料？使用者指定主機上版檔與模板，排除主機帳號。
* Q2（架構、QA）無可用 VPN 時怎麼辦？只開本機，不能改用一般網卡。
* Q3（UX）如何辨識入口？啟動視窗列出網址，瀏覽器沿用原生登入和工具既有狀態列。
```

---

```
h1. US-01｜貼上並維護 ReleaseTRM

----

h1. User Story
* *As a* 上版人員
* *I want* 在 Excel 式表格貼上並編輯 QA 提供的 Jira TRM 內容
* *So that* 我不用逐格重打就能整理出本次要上的 job 與版本

----

h1. Criteria
h2. 版面與欄位
* 表格欄位依序為 DEV job、DEV BUILD #、Script List、SIT job、SIT BUILD #、SIT Latest #。
* A1 是 TRM 單號輸入格；內容從第 2 列開始。
h2. 貼上與編輯
* 可直接貼上 Jira 複製出來的多列多欄內容，只保留純文字，儲存格內換行要保留。
* 貼上範圍超過現有列數時自動擴充；一次貼上算一個可復原步驟。
* 支援方向鍵、多格選取、複製、剪下、刪除、復原／重做、插入／刪除列。
h2. 欄寬
* ReleaseTRM、SIT_UAT、環境表皆可拖曳欄位標題右緣調整欄寬；雙擊還原；欄寬保存在上版檔案內（D27）。
h2. 複製與模板
* 「複製為 Jira 格式」把表格轉成 Jira Wiki Markup 並複製到剪貼簿。A 欄 DEV 與 D 欄 SIT Job 分別使用畫面上兩個可編輯的基底網址（D25）。
* 「載入預設模板…」先列出模板清單供選擇；每一列可「開啟資料夾」用檔案總管開啟該模板本機路徑（D31）；「儲存為預設模板…」可覆蓋既有或另存為新模板，並可「設為預設模板」（D26）。
* 畫面標題為「QA ReleaseTRM」；旁有可存檔的「來源 Jira」欄（D30）。名稱含 DB 的 job，版號與 Script List 不成對時空缺欄標紅；DEV／SIT 版號缺一邊導致 SIT Latest 空白時 F 標紅（D28、D29）。
* SIT_UAT 的 UAT No. 可手動輸入；填入後狀態改為「已填 UAT No.」；SIT No. 有值但 UAT No. 空白時標紅（D32）。
* 標題列存檔檔名可直接修改，儲存時使用此檔名（D33）。
* 環境表可新增、複製、重新命名、刪除（D35）。
h2. 列的類型
* 只有 A 欄有文字的列（如 B/F_DCS、B_CN/SEA、Else）是區段標題列；表頭列（DEV job／SIT job）也不參與計算；兩者都保留顯示。
* D 欄有值（且非表頭／區段標題）即視為 job 資料列；**不**檢查 A 欄是否以 Dev 開頭（D34）。
h2. Edge Cases
* 貼上內容無法解析時仍完成貼上，並標示有疑問的格子。
* 「清除貼上內容」需確認，且可復原。
* 單號改變時，檔名建議與輸出頁同步更新。

----

h1. Acceptance Criteria
h2. 貼上
*Scenario 1：貼上 Jira 內容*
* 使用者複製 Jira 的 40 列內容，點選 A2 後貼上
* 系統從 A2 起展開 40 列，不帶任何字型或顏色格式，並顯示「已貼上 40 列」

*Scenario 2：貼上超出現有列數*
* 表格目前 20 列，使用者貼上 35 列
* 表格自動擴充至 35 列，按一次復原即全部還原

h2. 列辨識
*Scenario 3：區段標題列*
* 某列只有 A 欄是「B_VN」
* 該列顯示為區段標題，不被當成 job，不出現在 SIT_UAT 的清單

h1. Questions
* Q1（SA/BA）：已決議（D8）：貼上區從 A2 起、A~F 欄；B2 為口誤。
* 補充（D9 樣本）：C 欄可為 N/A、單一檔名或逗號相連的多個腳本；B、E 欄的數字被貼成 `302.0` 時一律顯示為整數。
* Q2（架構）：表格元件是否能完整保留儲存格內換行？需以 spike T1 驗證。
* Q3（QA）：Jira 欄位裡的 HTML 連結要保留成文字還是移除？預設只留文字。
* Q4（UX）：貼上後是否需要一個「撤銷貼上」的明顯按鈕？預設以 Ctrl+Z 為主，另顯示提示列。
```

---

```
h1. US-02｜自動取得最終 SIT 版號與腳本

----

h1. User Story
* *As a* 上版人員
* *I want* 系統自動算出每個 SIT job 的最終版號與腳本
* *So that* 我不用自己從多組版號中挑最後一個

----

h1. Criteria
h2. F 欄計算
* E 欄可有多組號碼，以空白（含全形空白、換行）分隔；F 欄顯示最後一組。
* 號碼可帶前置 #，F 欄只保留數字。
* 最後一組不是純數字時，取最後一個純數字組；整格沒有數字則 F 欄為空並標警示。
* F 欄是計算欄，不可直接編輯；點選時顯示計算依據。
h2. 腳本
* C 欄是 N/A（不分大小寫）代表沒有腳本。
* C 欄空白代表尚未提供，顯示警示，不當成 N/A。
h2. 衝突
* 同一個 SIT job 在多列有不同 F 值時，標示衝突並暫停帶出，直到使用者保留其中一列。

----

h1. Acceptance Criteria
*Scenario 1：多組版號*
* E 欄為「1021 1034 1038」
* F 欄顯示 1038

*Scenario 2：含井字號與全形空白*
* E 欄為「#1021　#1040」
* F 欄顯示 1040

*Scenario 3：無腳本*
* C 欄為「n/a」
* 該列腳本顯示 N/A，不帶入任何腳本

*Scenario 4：重複 SIT job 衝突*
* 同一 SIT job 在第 10 列 F=1038、第 33 列 F=1040
* 兩列標示衝突，SIT_UAT 暫不帶出該版號

h1. Questions
* Q1（BA）：E 欄若出現「1038(hotfix)」這類帶文字的號碼，是否仍取 1038？預設取純數字部分。
* Q2（QA）：衝突時取「後者」還是要求人工選擇？預設人工選擇。
* Q3（架構）：計算邏輯以純函式實作並用真實樣本測試，可接受嗎？
* Q4（PM）：現行 Sheet 有 SIT Latest # 的第二層備援查詢（以 C 欄比對），是否仍需要？預設不重現，除非有實例。
```

---

```
h1. US-03｜SIT↔UAT 對應與本次上版清單

----

h1. User Story
* *As a* 上版人員
* *I want* 看到本次有版號的 SIT 機器對應到哪台 UAT
* *So that* 我知道這次要推哪些機器到 UAT

----

h1. Criteria
h2. 欄位與維護
* 欄位為 weblogic 勾選、別稱、SIT job、SIT No.、UAT job、UAT No.、UAT Rollback #、ReleaseTRM Script、UAT 網址。
* 所有欄位可維護；可新增、刪除、排序、貼上多列。
h2. 本次清單
* SIT job 在 ReleaseTRM 有 F 欄版號的列才算本次上版，顯示版號；沒有的列灰色且不可推送。
* ReleaseTRM 有、但 SIT_UAT 沒有的 SIT job，列在頁面頂端，並可一鍵新增對應列。
h2. 網址
* UAT 網址空白時，用「Jenkins 基底網址＋URL 編碼後的 UAT job 名稱」自動組成；手動填寫者優先。
h2. 別稱
* 同別稱代表正式環境需要同一個版號，可有多台正式機器對應。
* 每一列各自依自己的 SIT job 名稱，取 ReleaseTRM 同名 SIT job 的 SIT Latest #；同名才上版（D6）。同別稱的多列取得不同版號時只顯示提示，不阻擋輸出。
h2. 此次需上版與 DB 腳本警示
* 每列有核取方塊「此次需上版」，預設勾選（取代原本的上版日期欄）；取消勾選的列不能推送、不進入輸出、不計入未推送警示（D24）。ReleaseTRM 有填 SIT Latest # 的列原則上都會上版（D21）。有版號、已勾選但未推送 UAT 的列顯示「有版號但未推 UAT」警示，推送前輸出頁會阻擋複製。
* 名稱帶有 DB 的列，若本次要上版但 ReleaseTRM 的 Script List 為空白或 N/A，在該列、頁面頂端與輸出頁顯示警示（不阻擋）（D23）。
h2. 其他旗標
* weblogic 勾選決定輸出時是否帶出環境表的 Weblogic 名稱與 VN Weblogic 名稱。
* SIT_UAT 沒有「不退版」欄位；是否支援退版由環境表每個機器列的「支援退版」勾選決定，不支援者退版號顯示 X（D20）。
* 含腳本的列有「腳本要上的環境」：只列出環境表中有機器列指向該列的 Farm，顯示所屬環境表與機器名稱；預設全不勾（D17、D20）。勾選的環境可編輯該環境要上的腳本文字（例如只上其中一部分），預設帶入完整腳本（D22）。

----

h1. Acceptance Criteria
*Scenario 1：本次清單*
* ReleaseTRM 中 TCG SIT - 10 LGS Deployment 的 F=1038
* SIT_UAT 對應列顯示 SIT No.=1038 並可推送；其他沒有版號的列為灰色

*Scenario 2：未對應清單*
* ReleaseTRM 出現 SIT job「TCG SIT - 99 NEW Deployment」，SIT_UAT 無此列
* 頁面頂端列出該 job，按「新增對應列」後出現一列待填的 UAT 資訊

*Scenario 3：別稱重複，各列獨立判斷*
* 兩列別稱都是 DOS，但其 SIT job 名稱不同；ReleaseTRM 只有其中一個 SIT job 有 SIT Latest #（20）
* 只有該 SIT job 對應的列顯示 SIT No.=20 並可推送；另一列為灰色，不進入輸出

*Scenario 4：有版號但尚未推送*
* ReleaseTRM 的 LGS Patch DB 有 F=192，使用者尚未推送到 UAT
* 該列顯示「有版號但未推 UAT」警示，輸出頁阻擋複製，直到推送完成

*Scenario 4b：DB 類沒有腳本*
* ReleaseTRM 的 DCS V2 - DB Patch 有 SIT Latest #，但 Script List 空白
* SIT_UAT 該列顯示「DB 類但無腳本」，頁面頂端與輸出頁各有一則警示；不阻擋

*Scenario 4c：此次不上版*
* 使用者取消勾選 LGS Patch DB 的「此次需上版」
* 該列不能推送、不進入輸出，也不再出現未推送警示

*Scenario 5：腳本環境只列有對應機器的 Farm*
* LGS Patch DB 的腳本要選上版環境，環境表只有 Farm1、B2B 的機器列指向此列
* 對話框只列 Farm1、B2B，並顯示各自的環境表與機器名稱，預設都不勾；沒有任何機器列指向時顯示提示

*Scenario 6：某環境只上一部分腳本*
* LGS Patch DB 的腳本為 a.lst,b.lst；Farm1 要上完整腳本，FarmH1 只上 b.lst
* 勾選 Farm1 保留預設文字，勾選 FarmH1 並把文字改為 b.lst
* 輸出的 Farm1 Comment 為 a.lst,b.lst，FarmH1 Comment 為 b.lst；推送 UAT 仍傳完整腳本

h1. Questions
* Q1（BA）：已決議（D6）：依 ReleaseTRM 同名 SIT job 的 SIT Latest # 才上版。
* Q2（架構）：已決議：環境表每列指向確切的 SIT_UAT 列（匯入時由公式參照還原）。
* Q3（QA）：灰色列是否仍可手動編輯？預設可編輯。
* Q4（UX）：本次清單是否預設只顯示有版號的列？預設顯示全部，提供「只看本次」切換。
```

---

```
h1. US-04｜手動推送單台機器到 UAT

----

h1. User Story
* *As a* 上版人員
* *I want* 逐台按鈕把 SIT 版號與腳本送到 UAT Jenkins
* *So that* 即使途中新增機器，也不會誤送

----

h1. Criteria
h2. 觸發規則
* 每列各有一個「推送到 UAT」按鈕；另提供「全部推送到 UAT…」與「缺漏 N 項」。推送前檢查阻擋缺漏（別稱／UAT job 空、DB 無腳本、DB 有腳本無版本號、憑證未設）；通過後逐條推送，失敗略過且 UAT No. 維持空白。不再提供 dry-run（D40、D41）。
* 按下後先顯示確認視窗，列出 UAT job、SIT 版號、腳本、目標網址，使用者確認才送出。
* 該列在本檔已觸發過時，再按需二次確認。
h2. 設定 UAT Jenkins 網址
* 上版人員在「設定」讀取最新建置號成功後，工具自動在這台電腦保存基底網址，SIT_UAT 的 K 欄立即用此網址組成每列連結。查詢失敗時沿用上一次可用的設定。
* 尚未設定網址時，進入 SIT_UAT 會看到提示，可直接前往設定頁填寫網址，或選擇稍後設定並留在 SIT_UAT 繼續編輯。
h2. 模式與憑證
* 預設 dry-run：不送請求，只顯示將送出的網址與參數（Token 遮罩）。
* Jenkins 帳號與 API Token 只存在本機服務記憶體，不寫入存檔、日誌或畫面。
h2. 結果
* 觸發前先讀取該 UAT job 目前最新成功建置號，存為退版號；觸發後取得新建置號顯示在 UAT No.；提供 console 連結。
* 每次觸發寫入紀錄：時間、UAT job、SIT 版號、腳本、結果。
h2. 失敗
* 驗證失敗、逾時、找不到 job、參數不符時顯示原因並可重試，且不改動該列版號。
* 參數名稱未提供前維持 dry-run，只提供「開啟 UAT 網址」。

----

h1. Acceptance Criteria
*Scenario 1：dry-run*
* dry-run 開啟，使用者按 LGS 的「推送到 UAT」並確認
* 不送出任何請求，顯示將送出的網址與參數，紀錄標記為 dry-run

*Scenario 2：中途新增機器*
* 已推送 3 台後新增第 4 台
* 第 4 台為待推送，前 3 台狀態不變，且沒有任何自動送出

*Scenario 3：重複觸發*
* 某列已在 10:20 觸發，使用者再按
* 顯示「已於 10:20 觸發過，確認再次推送？」，選取消則不送出

*Scenario 4：Jenkins 失敗*
* Jenkins 回 401
* 顯示「驗證失敗」，該列版號與退版號維持原值

h1. Questions
* Q1（架構）：參數已確認為 `BUILD_NUMBER`（SIT 版號）與 `LIST_FILE`（腳本）；驗證方式、crumb、`LIST_FILE` 多腳本格式與 N/A 處理待 U3b（未確認前維持 dry-run）。
* Q2（資安）：Token 是否每次啟動都要輸入？預設是，不落地。
* Q3（QA）：是否輪詢到建置完成才顯示 UAT No.，還是觸發後立刻取排隊號？預設輪詢取建置號並顯示進度。
* Q4（PM）：真實觸發需在 工作規範.md 登錄已確認項目並由使用者授權，是否同意？
```

---

```
h1. US-05｜顯示最新 UAT 版號與退版號

----

h1. User Story
* *As a* 上版人員
* *I want* 隨時看到每台機器目前的 UAT 版號與上一版
* *So that* 出問題時能快速用上一版退版

----

h1. Criteria
* UAT No. 顯示最近一次成功觸發後取得的建置號。
* UAT Rollback # 顯示觸發前的最新成功建置號；沒有觸發紀錄時為空白。
* SIT_UAT 一律記錄觸發前的實際最新建置號；環境表中「支援退版」未勾選的機器列，退版號顯示 X（D20）。
* 退版號可手動覆寫，覆寫後有標記，並記錄原值。
* 可按「重新讀取 UAT 版號」更新單列，不會觸發建置。
* 退版號採「觸發前實際最新建置號」（Jenkins lastBuild.number），而非 UAT 號減 1（D5）；該建置結果非 SUCCESS 時在確認視窗顯示警示，不阻擋。

----

h1. Acceptance Criteria
*Scenario 1：觸發後*
* LGS 觸發前最新為 500，觸發後新建置為 503（501、502 失敗）
* UAT No.=503；UAT Rollback #=500

*Scenario 2：DB Patch*
* LGS Patch DB 觸發成功，環境表中對應的機器列「支援退版」未勾選
* SIT_UAT 記錄實際退版號，環境表與輸出的退版號顯示 X

*Scenario 3：手動覆寫*
* 使用者把退版號改為 498
* 欄位顯示覆寫標記，紀錄保留原值 500

h1. Questions
* Q1（BA）：已決議（D5）：採觸發前實際最新建置號。
* Q2（QA）：重新讀取失敗時是否保留舊值？預設保留並提示。
* Q3（架構）：是否只計成功建置？預設只計成功。
* Q4（UX）：覆寫標記如何呈現？預設在格子角落標記並有提示。
```

---

```
h1. US-06｜維護正式環境表與別稱

----

h1. User Story
* *As a* 上版人員
* *I want* 自己維護每個環境的正式機器與別稱
* *So that* 新增 Farm 或機器時不用改公式

----

h1. Criteria
h2. 環境清單
* 以 Excel 式表格維護；目前資料約 36 個環境、約 980 列。
* 環境名稱：DCS 以外的新環境必須以 CN␣、VN␣、OTHER␣ 開頭（例如 CN Farm8）；不符合者不能建立，名稱不可重複。
* 可從既有環境複製建立新環境；複製後機器名稱需逐一確認。
* 重新命名同步更新輸出頁；刪除前顯示會一併刪除的列數並確認，可復原。
h2. 機器列
* 欄位：指向的 SIT_UAT 列（別稱 – SIT job）、群組、Weblogic 名稱、VN Weblogic 名稱、PROD 子系統名稱、Comment、Remark、Upload Build、排序；版號與腳本由指向的列帶入唯讀。
* 指向的 SIT_UAT 列必須存在，否則標錯誤，且不能用於輸出。
* 環境表另有 Jenkins 網址與四個 Weblogic 標籤（一般／獨立輸出 × 一般／VN）。
* 輸出環境以 Farm 名稱合併 CN／VN／OTHER 三個環境表。
h2. 環境設定
* 每個環境可設定自己的 Jenkins 網址；只檢查是否為空，有填就原樣輸出（不檢查是否為網址或佔位文字）。（D37）
* 「儲存設定」一次保存目前環境的 Jenkins 網址與四項 Weblogic 標籤，下次啟動可按環境名稱帶入。

----

h1. Acceptance Criteria
*Scenario 1：新增 Farm*
* 使用者新增「CN Farm8」並選擇從「CN Farm7」複製
* 建立後有與 CN Farm7 同數量的列，別稱與群組保留

*Scenario 2：命名不合規*
* 使用者輸入「ABC Farm1」
* 顯示「環境名稱須以 CN、VN 或 OTHER 開頭」，不建立

*Scenario 3：別稱不存在*
* 某列別稱填「XYZ」，SIT_UAT 無此別稱
* 該列標紅，輸出前檢查顯示阻擋項目

h1. Questions
* Q1（BA）：DCS PCSO、Lotto PCSO 是否屬於特例命名？預設視為既有環境，新增才套規則。
* Q2（架構）：已決議（U9）：以列 ID 指向確切的 SIT_UAT 列。
* Q3（QA）：複製環境後是否要清空機器名稱？預設保留並標示待確認。
* Q4（UX）：環境多達 36 個，是否需要搜尋與群組折疊？預設需要。
```

---

```
h1. US-07｜選擇輸出內容、環境與順序

----

h1. User Story
* *As a* 上版人員
* *I want* 勾選要輸出的內容與環境並調整順序
* *So that* 輸出只含這次需要的環境

----

h1. Criteria
* 兩種輸出：一般 TRM（T1）與獨立 Weblogic TRM（U1），各有勾選；都不勾選時顯示空白提示。
* 環境清單列出所有環境，標示本次有內容者（至少一列已帶出 SIT 版號且別稱對得上）；預設只勾選有內容者。
* 環境順序以排序數字由小到大排列，預設沿用現行順序（FarmH1 > Farm1 > FarmS2 > Farm7 > Farm6 > Farm5 > Farm4 > Farm3 > Farm2 > B2B），可拖曳調整。
* 群組排序：Front 與 TAC 為 10、IMS 為 20、CBS 為 30、其餘為 1，可自訂。
* 編排 Jira 工單時，上版人員能一眼找到「共用標題後綴名稱」，並從左側找到還要分配的 Farm。例如工單 1 已有 FarmH1 和 FarmS2 時，左側只列出其餘已勾選的 Farm。
* 工單建立後，上版人員仍可增減或重排 Farm、修改標題及 Deployment Time，再將變更更新到原 Jira 工單。
* 身為上版人員，我可以一次移除這張工單的所有 Farm，回到「已勾選的 Farm」重新分配，同時保留其他工單的內容。
* 我可以依 Jira 工單及單內 Farm 順序，逐則複製給 CS 的 TG 上板通知。草稿可先複製兩行通知，建單後通知會附上對應 Jira 網址。
* 編排工單時，我可以在含 FarmH1 或 Farm1 的工單上看到紅字提醒。上版完成後，我可以到第 ⑥ 頁籤編輯並複製對應的 QA 測試通知。
* 按「建立Jira」時，上版人員希望工具檢查 QA ReleaseTRM 的來源 Jira，將需要處理的來源單推進到 ACTION NEEDED，保留 CLOSED 與已在 ACTION NEEDED 的來源單。
* 來源狀態無法直接轉換時，我要看到原因並保留草稿。尚未填寫來源時，我可以返回填寫或繼續建單。
* 儲存上版檔後，我可以繼續更新原單。將相同編排存成模板後，我可以重新使用欄位值為下一次部署建單。
* 輸出前檢查：版號衝突、別稱找不到、Weblogic 必要欄位缺漏；阻擋項目會停用複製。

----

h1. Acceptance Criteria
*Scenario 1：預設*
* 本次只有 CN Farm1 與 B2B 有內容
* 清單只預設勾選這兩個，並依順序排列

*Scenario 2：調整順序*
* 使用者把 B2B 拖到第一位
* 預覽中 B2B 區塊出現在最前面，審批訊息的佈署順序同步更新

*Scenario 3：阻擋*
* 有一組版號衝突
* 輸出頁頂端列出阻擋項目，複製按鈕停用並說明原因

h1. Questions
* Q1（BA）：已由樣本確認：T1＝一般、U1＝獨立 Weblogic；組合時環境間以空白行分隔，並顯示字元數與超限警示（U10、U12）。
* Q2（QA）：「有內容」的判斷是否也要求腳本非空？預設不要求。
* Q3（架構）：排序資料放在存檔內，可接受嗎？預設是。
* Q4（UX）：是否提供「全選／全不選」？預設提供。
```

---

```
h1. US-08｜產生 Jira Wiki 輸出、預覽與模板

----

h1. User Story
* *As a* 上版人員
* *I want* 一鍵複製可直接貼進 Jira 的內容，並可預覽與調整模板
* *So that* 不用手動排版，也不會貼錯格式

----

h1. Criteria
h2. 輸出格式
* 每個環境以「* Execute on 環境名 Jenkins（網址）」開頭，後接該環境有內容的群組面板，群組之間空白行分隔。
* 面板表頭為 ||SubSystem||DEPLOYED||SIT BUILD #||UAT Rollback #||UAT BUILD #||Comment||Upload BUILD #||PROD BUILD #||Remark #||。
* 資料列為 | PROD 名稱| Y| SIT 版號| 退版號| UAT 版號| Comment| Upload| | Remark|。
* 有勾選 weblogic 的列，前後加入 |Weblogic 名稱 Stop|Y|X|X|X|機器清單|X| | | 與對應的 Start 列；機器清單為去重後以逗號相連；有 VN Weblogic 名稱者另產生一組。
* 獨立 Weblogic 輸出依序為 DB 面板、獨立 Weblogic 面板、一般部署面板。
* 獨立輸出時，若「Weblogic 標籤（獨立輸出）」與「VN Weblogic 標籤（獨立）」同名（或此次上版多個環境表使用相同獨立標籤字串），對應 Job 合併進同一個 `{panel}`，Stop／Start 列出該標籤下全部機器。（D36）
h2. 模板
* 可編輯表頭、資料列格式、Weblogic Stop／Start 列、Execute on 行、面板標題與審批訊息模板，每項可還原預設。
* 模板用到未定義變數時，預覽顯示錯誤，不產生半成品。
* 模板與資料保存在同一個存檔。
h2. 預覽與複製
* 預覽有「原始 Wiki 文字」與「Jira 渲染預覽」兩種檢視；渲染涵蓋輸出會用到的語法。
* 按「複製」把勾選的輸出放入剪貼簿並顯示字元數。
* 同資料同模板產生的文字完全相同。

----

h1. Acceptance Criteria
*Scenario 1：一般輸出*
* CN Farm1 的 LottoCN.Farm1 群組有 LGS 與 LGW 兩列，且已勾選 weblogic
* 輸出含 Execute on 行、一個 panel、Weblogic Stop 列、兩列資料、Weblogic Start 列

*Scenario 2：複製*
* 使用者按「複製」
* 剪貼簿內容與原始 Wiki 文字完全相同，畫面顯示「已複製 N 字元」

*Scenario 3：模板錯誤*
* 使用者在資料列模板輸入未定義變數 {foo}
* 預覽顯示「未定義變數：foo」，複製按鈕停用

*Scenario 4：黃金樣本*
* 以 3 份真實 TRM 與當次現行 Sheet 輸出為基準
* 新工具輸出與基準逐字一致

h1. Questions
* Q1（BA）：換行採 LF 還是現行 Sheet 的 CR？以實際貼入 Jira 的結果驗證。
* Q2（QA）：真實樣本已由使用者提供（TRM-42634、TRM-43491），黃金檔在本機 `參考文件/golden/`，入庫前須去識別化；比對以統一換行與空白行後逐項一致為準（U10）。
* Q3（架構）：模板語法是否採簡單的 {變數} 取代，而非完整程式語言？預設是，以降低維護成本。
* Q4（UX）：Jira 渲染預覽是否要與公司 Jira 版本一致？預設以標準 Wiki 語法渲染，並提示以實際 Jira 為準。
```

---

```
h1. US-09｜存檔、另存新檔與開啟舊檔

----

h1. User Story
* *As a* 上版人員
* *I want* 隨時保存目前輸入，並能另存或開啟舊檔
* *So that* 每次上版的資料都能留存與重用

----

h1. Criteria
h2. 另存與存檔
* 2026-12-02 D39：儲存與開啟固定使用專案根目錄的 version history 資料夾，不再開系統選檔視窗。
* Header 移除「另存新檔」，功能併入標題為「儲存」的 Popup；只輸入名稱，右側固定顯示不可編輯的 .gedrel；不重複附加副檔名。空白或無效名稱必須先修正。
* 同名檔案必須提示完整檔名並確認覆蓋；返回修改保留輸入，取消不改目前狀態。
* 「存檔」覆蓋目前檔案，覆蓋前保留 .bak（最近 3 份，可調）；無目前檔案時等同另存。
* 先在記憶體序列化並驗證可讀回，才寫入；寫入失敗要明確告知檔案未儲存。
* 透過本機服務存檔；成功才更新目前檔名及未儲存標記。
h2. 開啟
* 「開啟舊檔」用下拉選單列出 version history 的 .gedrel，可依名稱篩選；選好後按「開啟檔案」才載入，之後存檔寫回該目錄。有未存檔變更時先確認。
* 沒有檔案、無搜尋結果、讀取中或讀取失敗時顯示原因；未選檔不可開啟。清單可重新整理，失敗不改目前資料。
* 舊 schema 自動升級並提示，升級前備份；較新版本拒絕載入；損毀檔不改動畫面並顯示錯誤位置。
h2. 內容與安全
* 存檔含 TRM 單號、ReleaseTRM、SIT_UAT、環境表、輸出勾選與排序、模板、設定、觸發紀錄與 schema 版本；不含任何憑證。
* 上版檔及工作區模板記錄保存當下的 DEV／SIT 基底網址和各環境五項設定，載入時使用所選資料的值。
* 標題顯示未存檔標記；離開或開檔前確認。
h2. 輔助（提案）
* 自動暫存每 60 秒一次，意外關閉後詢問復原，可一鍵清除。

----

h1. Acceptance Criteria
*Scenario 1：另存*
* 使用者按「儲存」，輸入 TRM-43415，右側固定顯示 .gedrel
* 確認儲存後檔案存在於專案 version history/TRM-43415.gedrel，標題顯示該檔名

*Scenario 2：覆蓋與備份*
* 使用者開啟舊檔修改後存檔
* 確認覆蓋後檔案更新，目前 AppData 備份目錄多一份 .bak

*Scenario 3：寫入失敗*
* 目標磁碟唯讀
* 顯示「檔案未儲存」，畫面資料不變，仍標示未存檔

*Scenario 4：舊版檔案*
* 載入 schema v1 檔案而程式為 v2
* 先備份後升級，顯示「已由 v1 升級為 v2」

h1. Questions
* Q1（架構）：D39 沿用目前 AppData 備份位置，主檔固定放在專案 version history。
* Q2（QA）：存檔過程中斷電的復原？預設靠 .bak 與寫入前驗證。
* Q3（PM／UX）：D39 使用目錄內檔案下拉選單，選取後須按按鈕開啟；不列其他位置的最近檔案。
* Q4（資安）：存檔不含憑證，但含內部機器名；使用者可接受嗎？
```

---

```
h1. US-10｜授權 Lark 並存送檔案

----

h1. User Story
* *As a* 上版人員
* *I want* 經由瀏覽器授權 Lark，把檔案存到指定的雲端資料夾
* *So that* 團隊能在雲端取得這次上版檔案

----

h1. Criteria
h2. 啟用與設定
* 預設關閉，關閉時不顯示 Lark 按鈕。
* 啟用需設定 App ID 與目標資料夾網址；從網址解析資料夾代碼，格式錯誤則提示。
* App Secret 只由本機服務的環境變數提供，不接受貼進畫面或存檔。
h2. 授權與上傳
* 按「連接 Lark」導向 Lark 授權頁，同意後回到本機回呼網址；憑證只存在記憶體。
* 按「存到 Lark」上傳目前存檔內容，預設檔名為 TRM 單號加副檔名，完成後顯示檔案連結。
* 超過 20 MB 時拒絕並說明上限。
* 同名檔案預設新增一份（加時間後綴）；覆蓋需使用者確認。（U8）
h2. 失敗
* 授權逾期、權限不足、無寫入權限、網路失敗都顯示原因與下一步，且本機存檔不受影響。
h2. 範圍
* 「從 Lark 開啟」不在第一版；使用者可先下載再用「開啟舊檔」。

----

h1. Acceptance Criteria
*Scenario 1：授權並上傳*
* 使用者啟用 Lark、完成授權後按「存到 Lark」
* 檔案出現在指定資料夾，畫面顯示檔案連結

*Scenario 2：授權逾期*
* 上傳時授權已過期
* 顯示「授權已過期，請重新連接」，本機檔案狀態不變

*Scenario 3：未啟用*
* 功能開關關閉
* 畫面沒有任何 Lark 按鈕

h1. Questions
* Q1（資安）：公司是否允許把上版資料存放在 Lark Suite？（U8、L2）
* Q2（架構）：憑證是否需要跨工作階段保存？預設不保存，每次授權。
* Q3（BA）：Lark 應用由誰申請與維護？（U8）
* Q4（QA）：以模擬伺服器驗證到何種程度才算完成？預設契約測試＋一次真實沙盒測試（需授權）。
```

---

```
h1. US-11｜一次性匯入既有 Google Sheet

----

h1. User Story
* *As a* 上版人員
* *I want* 把現有 Sheet 的設定匯入新工具
* *So that* 我不用重新手打 36 個環境與近 1000 列機器

----

h1. Criteria
* 在設定頁選擇匯出的 .xlsx，只讀取不修改原檔。
* 以表頭名稱辨識欄位；缺少必要表頭時中止並說明缺哪一欄。
* 環境表每列與 SIT_UAT 列的綁定，優先由 `=SIT_UAT!C<列>` 公式參照還原，不以別稱猜測。
* 匯入內容：SIT_UAT 的別稱、SIT job、UAT job、UAT 網址、weblogic 勾選；各環境表的別稱、群組、Weblogic 名稱、PROD 名稱、Comment、Remark、Upload、排序；TabSetting 對應；環境 Jenkins 網址；Copy Page 排序與審批訊息模板。
* 不匯入任何帳號、密碼、Token；偵測到疑似憑證只警告並提醒輪替。
* 匯入後顯示報告：每筆問題與處理方式，不得靜默丟棄；已知別稱重複（DOS、NMS、DCS V2 - DB Patch 各 2 次）與 SIT job 重複（TCG Admin TAC 3.0 UI 3 次、TCG SIT - 00 DB PATCH ACS 2 次）需列出並標示待確認。
* 顯示統計（環境數、機器列數、對應列數）並與來源核對；目前來源為 36 個環境、約 980 列、96 列對應；使用者確認後才套用。

----

h1. Acceptance Criteria
*Scenario 1：匯入參考檔*
* 使用者選擇參考 xlsx
* 報告顯示 36 個環境、約 980 列機器、96 列對應，並列出重複別稱問題

*Scenario 2：憑證*
* 來源 SIT_UAT 含帳密欄位
* 匯入後檔案內沒有任何帳密，畫面顯示輪替提醒

*Scenario 3：缺表頭*
* 檔案缺少「SIT job」欄
* 匯入中止並顯示缺少的欄位

h1. Questions
* Q1（BA）：匯入後要覆蓋目前資料還是合併？預設只允許在空白檔案或確認後覆蓋。
* Q2（QA）：Google 的公式欄（如 H、I、J）不匯入，改由新工具計算，可接受嗎？預設是。
* Q3（架構）：TabSetting 矩陣如何轉成機器列上的群組？需以實例驗證。
* Q4（資安）：匯入報告與日誌不得含憑證，如何驗證？以自動掃描確認。
```

### US-09 最終補充（2026-12-02）

使用者可直接在檔案下拉選單輸入關鍵字，不需額外搜尋框；選定並按開啟後才載入。統一儲存保留自由輸入、同寬檔名建議、即時同名提示、確認覆蓋及原有 AppData 備份。驗收依 v1.7 與 qa/history-acceptance.md。

### US-12 使用者流程圖

上版人員可在「使用者流程圖」依序選擇開始方式、整理資料、編排工單及儲存方式。每個入口可開啟對應畫面或對話框。輸出畫面的七個頁籤依步驟編號，允許直接切換。

### US-01 補充 · 比對 SIT 最新建置

上版人員可以分別保存 SIT 與 UAT 的 Jenkins 網址及憑證。整理 QA ReleaseTRM 時，可以看到哪些 F 欄版號與同列 SIT job 的最新建置不同，確認後可直接繼續原有上版流程。
