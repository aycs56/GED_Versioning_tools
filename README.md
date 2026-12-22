# GED 上版工具

本機網頁，用來取代 Google Sheet 上版作業。請用 **Chrome 或 Edge**，並只在這台電腦開。

## 怎麼啟動

1. 安裝 [Node.js](https://nodejs.org/) 20 或以上。
2. 雙擊 `啟動.bat`。第一次會安裝套件，然後開啟本機工具。預設網址為 `http://127.0.0.1:4173/`。若已有服務占用連接埠，新啟動的服務會依序嘗試下一個連接埠，並在瀏覽器開啟實際使用的網址。
3. 也可以在專案目錄執行：

```text
npm install
npm start
```

服務只聽 `127.0.0.1`。從別的機器連進來會被拒絕。

「啟動.bat」會暫時使用 UTF-8 顯示中文，正常結束後還原命令提示字元原有的字碼頁。若正在使用舊版啟動視窗，請先儲存上版檔，關閉舊視窗後再雙擊新版批次檔。

## 這版做得到

- 在 QA ReleaseTRM、SIT_UAT 或環境表的目標列按右鍵，即可往上或往下插入一列。也可以先點列號，再按「新增一列」或「新增機器列」。未選列時會加在表尾。
- 從「模板」下方的「新增機器」選擇區段、填寫 DEV 與 SIT job，沒有腳本會自動填 N/A。核對別稱、Weblogic 和 UAT job 後，可切換環境或按「再加一台」。只有填寫的列會加入工作區。按「完成新增」後，請儲存上版檔或另存模板。
- 每台機器預帶該環境表最常用的輸出群組，點群組名稱可更改。**Upload 填 X 代表不可事先上傳，也不能退版。** 留白代表可事先上傳。DB job 或另有不支援退版設定的機器仍不能退版。
- 在「機器總表」用「環境對照」橫向查看所有環境，用「機器明細」逐台查看資料。可按名稱搜尋、篩選環境或點名稱回原表修改。[操作截圖與驗收紀錄](docs/ai-team/qa/machine-maintenance.md)

- 從「操作指南 → 使用者流程圖」可直接選擇開始方式、整理資料與推送 UAT、編排輸出工單，或儲存檔案與模板。輸出頁籤依操作順序標示 ① 預覽與複製、➁ Jira TRM建立、➂ 模板與審批訊息、④ PSO執行常用訊息模板、⑤ 生產上板通知訊息模板(TG)，可直接切換。
- 在第 ⑤ 頁籤按「複製訊息」即可取得單一 Farm 的 TG 通知。通知依工單從上到下、單內 Farm 從左到右排列。草稿可先複製兩行通知，建單後第三行會帶入該張工單的 Jira 網址。
- 貼上並編輯 QA ReleaseTRM、SIT_UAT、環境表；輸出頁預覽與複製 Jira Wiki。
- 在「輸出 → ① 預覽與複製」的「輸出環境（Farm）」旁勾選「全選有內容的環境」，只保留標示「有內容」的 Farm，原排序不變。旁邊的數字顯示已選數量與有內容的總數。取消全選會清空選取，也可以逐列調整。
- 在「輸出 → Jira TRM建立」選擇輸出格式與問題連結，再將 Farm 拖到各張工單。「內容順序」的箭頭表示該單由左至右的輸出順序，例如 FarmH1 → FarmS1 → FarmS2。左側只顯示已勾選、尚未加入任何工單的 Farm，順序與「預覽與複製」相同。從最後一張使用它的工單移除後，仍勾選的 Farm 會回到左側。
- 要重新分配整張工單的 Farm，請按「內容順序」右側的「移除全部」。可再從左側「已勾選的 Farm」將標籤加入任一張工單。
- 在「模板與審批訊息」填寫「更新內容 TCG 單」。「請審批」和「請開發檢查」中的 `{TRM單號}` 會依「Jira TRM建立」的區塊順序帶入已建立工單的網址，每行一個。
- `{環境順序}` 依 Jira 工單區塊順序編號，每張一行，例如 `1. 2026/12/10 下午 07:51 ： Farm1 > FarmH1`。填好 Deployment Time 並加入 Farm 後，草稿也會列入。時間採台北時間，Farm 依各單的「內容順序」排列。
- 步驟 3 淡藍區塊的「共用標題後綴名稱」會帶到每張草稿的標題末端，例如 `PROD Farm1 > Farm2 Deployment - 12 月例行上版`。建單後，自動標題會跟著該單的 Farm 順序更新，並保留建單時的後綴。也可直接改寫整個標題。
- 每張新工單預填新增當下的台北日期與時間。點選 Deployment Time 欄位任一處可開啟日曆。標題與 Deployment Time 在建立及更新時都必填。
- 按「建立Jira」時，工具會檢查 QA ReleaseTRM 的來源 Jira。來源單已是 CLOSED 或 ACTION NEEDED 時直接建單，其他狀態（含 OPEN）會先嘗試直接轉成 ACTION NEEDED。若 Jira 未提供直接轉換或無法確認結果，畫面會提示原因並保留草稿。來源空白時，可選「前往填寫來源」或「仍然建立」。正式工單仍須至少一個問題連結。
- 儲存上版檔會保留 Jira 單號。儲存模板會記住輸出格式、問題連結、共用後綴、各單類型、標題、部署時間、已勾選的 Farm 和排列順序。載入模板後，每張工單都是新草稿，可重新建單。
- 正式工單用 PRD Release Ticket，測試工單用 SIT Release Ticket，模塊為 GED.LGS，Environment 為 PROD。建單後仍可編輯標題和時間。按「更新Jira內容」會將標題、Deployment Time 與描述一起寫回原單號。儲存上版檔後可再開啟同一組工單。
- 在「設定 → Jira 連線」儲存 Jira 個人存取 Token，再到 QA ReleaseTRM 的「來源 Jira」輸入單號或工單網址。按「同步Jira內容至此」會先讀取描述，必要時從最新留言往前找表格。套用後可直接編輯或複製為 Jira 格式。
- 載入模板會帶入各區段表頭的 DEV BUILD # 和 SIT BUILD #。舊模板若缺少這兩個欄名，工具會在載入時補齊。
- QA ReleaseTRM 發現有 SIT 版號但缺少 SIT_UAT 對應時，黃色提示會列出 Job 名稱與列號。按「定位第 N 列」可捲到該列並標亮。按旁邊的「新增機器」會帶入該列的 DEV job、SIT job 和腳本，直接進入「核對 SIT_UAT」。填好別稱和 UAT job 後可選填環境資料。按「完成新增」才會寫入工作區，原 QA 列會保留。按「取消」會回到原提示。
- 存成 `.gedrel`。覆蓋時會把舊檔備份到 `%APPDATA%\GED_Versioning_tools\bak`（預設留 3 份）。
- 原有的 UAT Jenkins 帳號與 Token 沿用 `%APPDATA%\GED_Versioning_tools\jenkins.cred.json`。SIT Jenkins Token 由目前 Windows 帳戶加密，兩組憑證分開儲存在本機。
- 設定 UAT 網址：進入 SIT_UAT 時若尚未設定，按提示的「前往設定」。欄位預填 `https://uat-jenkins01.tc168.cloud`。按「讀取最新建置號」成功後，該網址會保存到這台電腦，同步用於 K 欄連結、退版號、版本差距和推送。
- 在「設定 → SIT Jenkins 帳號」填入網址、帳號與 API Token，按「儲存 SIT 設定」。輸入測試用 SIT job 名稱，按「讀取最新建置號」可測試連線。QA ReleaseTRM 的 SIT 網址、複製的 Jira 連結與 F 欄比對共用這組網址。DEV 網址可在 QA ReleaseTRM 另外儲存。DEV 和 SIT 初始網址都是 `https://dev-jenkins01.tc168.cloud/`。
- QA ReleaseTRM 的 F 欄保留 E 欄最後一個版號。標題旁的「共 N 筆」即時統計有版號的 F 格，每格算一筆。查詢失敗但仍有版號的格子會計入，空白和只有錯誤文字的格子不計。
- F 欄版號與 SIT 最新建置不同時標黃，上方列出數量及位置。B 有值但 E 空白、E 無法算出版號、缺少 SIT job 或讀取失敗時標紅，可在 F 格查看原因。修正資料、回到 QA ReleaseTRM 或重新聚焦視窗時會再次比對。
- SIT_UAT 的 E 欄比較本次和 UAT 已部署的 SIT 版號。同版只顯示版號。版號不同時，滑鼠移到 E 欄可查看兩個版號及差距。本次高出至少 5 版或低於已部署版號時會標黃，可按「開啟 SIT」在新分頁查看同列 D 欄的 Jenkins job。
- 環境表勾選「只看本次上板」後若少了一台機器，可先取消篩選，核對該機器對應的 SIT_UAT 列與本次 QA 的 SIT job 是否一致。即使兩列使用相同 UAT job，環境表仍依選定的那一列帶入版號。
- Jenkins 會區分名稱裡的空格數量。從 Google Sheet、xlsx 或 Jira 匯入時，若 SIT job 的顯示文字與 Jenkins 連結只差空格，工具會沿用連結中的完整名稱。載入舊檔、模板或貼上文字時，會依可唯一辨識的名稱補回連續空格，讓 QA ReleaseTRM 和 SIT_UAT 能對應。同一張表內若有多個只差空格的名稱，請依 Jenkins 連結逐列核對。
- 環境表的「儲存設定」會保存目前環境的 Jenkins 網址和四個 Weblogic 標籤。開啟上版檔或模板時會還原 DEV 網址及環境設定，SIT 連線沿用目前電腦的設定。
- 在「模板」找到「Google Sheet 整包預設」，按「從 Google Sheet 更新」可重新下載整份試算表並保存到本機。更新後可按「載入模板」套用，平時也可離線載入。環境 Jenkins 網址取自原表 `Copy Page` 的 T、X 欄，保留完整網址與原表填寫的文字。
- 模板的「開啟資料夾」可看到該份模板的 `template.json`。初次安裝用的快照在 `app/assets/google-sheet-default.local.json`，含內部網址，只存本機。搬到新電腦時可一併複製這個檔案。
- 推送 UAT：SIT_UAT 按「確認推送」後會向真實 Jenkins 送出 `buildWithParameters`（`BUILD_NUMBER`、有腳本才傳 `LIST_FILE`）。失敗不寫 UAT No.。緊急關閉請設 `GED_JENKINS_LIVE=0`。
- 可從本機 xlsx 或官方 Google Sheet 一次性匯入 SIT_UAT／環境表；帳號與密碼會略過。

畫面沿用 Glassmorphism／DataPulse；檔案 Popup 依 v1.6 確認與 v1.7 關鍵字下拉選單修正實作。

## 儲存與開啟上版檔

- Header 的檔案操作為「儲存」與「開啟舊檔」，統一使用專案根目錄的 `version history/`；首次使用會建立資料夾。
- 「儲存」可輸入新名稱，或從下方同寬快速選單帶入既有名稱後修改。`.gedrel` 顯示在欄位右側，不必輸入。
- 輸入同名檔案會立即提示；按儲存後仍須確認覆蓋。取消不會寫入，確認後先備份舊檔再儲存。
- 「開啟舊檔」使用單一關鍵字下拉選單。輸入關鍵字、選定檔案，再按「開啟檔案」；有未儲存的變更時會再確認。
- 目錄外的舊檔不會自動搬移。要在清單中開啟，可自行把 `.gedrel` 檔放入 `version history/`。此資料夾已排除於 Git。

## 上版服務與功能對照

Header 的「上版服務與功能對照」可在新分頁開啟指定的 [Lark 對照表](https://igxy0zaeo1r.sg.larksuite.com/wiki/DTv4w1WeWiAVfxkZ7IXlXIV4gOh?from=from_copylink)，原頁未儲存的內容保留，可返回繼續編輯。這項入口只開啟參考頁，不會將上版檔存到 Lark。實作與驗收見 [D40 驗收紀錄](docs/ai-team/qa/header-reference-link-acceptance.md)。

## 這版還沒做、也不要當成已完成

- 存到 Lark
- 用黃金樣本逐字比對輸出（真實樣本在本機 `參考文件/`，不進 Git）

## 測試

```text
npm test
npm run typecheck
```

不要把 `參考文件/`、憑證檔或任何含帳密的內容提交到 Git。
