# Team Run — GED 上版工具

## 2026-12-31　US-07-PROD／FR-PROD

**v3.20 驗收**　使用者確認版面後追加區段加 Job 名稱、無區段僅用 Job，以及第 ⑦ 頁籤閃爍。b363001 實作後，型別檢查、33 檔 282 項測試及 Chrome 的 jira-prod-builds、user-flow、qa-notices、pso-templates、jira-progress、jira-trm、jira-sync 七條流程通過。以模擬 Jira 核對每單連結與條列、每列重跑訊息、同區段不同 Job、缺少區段、略過、重查及部分失敗。未連正式 Jira、送出訊息或觸發部署。

本機 4173 以隔離瀏覽器唯讀開檔，核對待查 1 張、閃爍和減少動態效果，工作檔內容不變。既有程序同時提供 OpenVPN 分享，保留運作。重啟前若回應沒有區段欄位，頁面提示重啟，複製時只帶 Job 名稱。新增截圖與確認稿雜湊一致。

**追加 PSO 訊息**　從 7790a81 起，沿用本節角色與風險範圍。使用者指定重跑訊息帶入 Jira 部署區段，允許修訂英文文法。沿用輸出 ③ 的複製按鈕與 ⑦ 的每單一個區塊。由現有查詢解析標題，避免另發請求或用本機內容推測。依序比對互動稿、解析測試、每單及每區段剪貼簿文字，確認重查清除前次結果。開發測試使用模擬 Jira 與隔離的剪貼簿。

本機 web／api，standard，中風險。從 main 88c543e 開始，保留未追蹤的上版檔。上版人員指定 Jira 當下內容為準。PM 複核 [CEO v1.1](ceo-strategy-risk-report.md) 的內部流程、減少人工作業、P3 與 L1 及分享限制。沿用 Node 代理、既有 Token、工單清單與表格解析，免維護第二套 Jira 連線或快取失效規則。快照無法反映他人在 Jira 的更新。不改授權、存檔、索引或部署。實際單號和回應只在檢查時使用。開發採模擬 Jira。

單一對話。PM 評估 project-work-governance、pm-expert、requirements-format、writing-plans、brainstorming，採前三項。設計以 html-mockup-sketcher、ui-component-demo、speak-human-tw、taste-skill、impeccable 沿用 Glassmorphism。前後端評估 ponytail、ui-component-demo、test-driven-development、systematic-debugging、verification-before-completion，採前兩項。QA 評估 playwright、ui-component-demo、screenshot、playwright-interactive、verification-before-completion，採前兩項及 Vitest。無新市場、風格或發布決策。

1. PM 核對故事、需求與主檔後提交。設計更新 S05 和流程圖，核對截圖案例、狀態與文案，提交預覽，交由使用者確認。
2. 後端依 FR-PROD 測試唯讀查詢、欄位定位、例外、錯誤與分享邊界，通過後本機提交。此部分可獨立於視覺確認進行。
3. 前端依確認版本串接 ⑦，設計回看實際畫面。QA 實測建單、檢查、Jira 補填後重查、部分失敗與切檔。核對測試、型別、操作說明與追溯後本機提交。舊產物清單已有 design-handoff.md 雜湊不符，保留歷史證據。

**進度**　需求 f52a41f、初稿 1817870、依使用者指示分組的 v3.19 cf170e1。Chrome 159 在 1440、1280 px 操作互動稿，鍵盤切換、檢查時停用、連結焦點及部分失敗顯示通過。後端 c5fc28b 在本機通過 `npm.cmd test`（33 檔 280 項）及 `npm.cmd run typecheck`。模擬 Jira 驗證同一單號重查時版號由空白改為 57，第二次缺漏清單清空。沒有讀取實際工單或修改外部服務。

**正式頁面驗收**　重啟後 4173 已回傳查詢能力，當時 HTML 缺少 ⑦。7c1247a 將 v3.19 接入正式輸出頁和使用者流程圖。Chrome 159 使用隔離瀏覽器，從 4173 開啟使用者截圖的上版檔，② 有 1 張已建單，⑦ 顯示待檢查 1 張且按鈕可按，檔案位元組不變。僅讀取首頁、圖示、session、清單及指定上版檔。新頁籤及直接入口 #trm-prod 均已驗證。

型別及 280 項測試通過。Chrome 通過 jira-prod-builds、jira-progress、jira-trm、user-flow、qa-notices 五條流程。首次模擬 Token 狀態切換時因相同網址未重載 session，測試改用 reload 後重驗通過。實際 Jira 連線及寫入均未執行。新產物已核對 SHA-256，既有 9 筆清單不符的紀錄未清理。

## 2026-12-31　US-04-RGS／FR-RGS

**範圍與風險**　web／api／automation，高風險，deep。主機操作者決定是否觸發 Jenkins。需求限既有 F 的目錄型格式及設定頁同格式測試，欄位、順序和例子明確，含補充的當前版號填寫。免重複確認需求。沿用 S03、S06、S09 既有表格、輸入框、結果與確認視窗，只改資料與 API，不增元件、視覺稿或公開網頁。開發不觸發真實 Jenkins。

**決策**　沿用 [CEO v1.1](ceo-strategy-risk-report.md) 的內部上版需求、既有 Node 整合及 P3、P4、L1。比較同一小組一年維護成本，沿用現有端點和憑證隔離，只需測一套排程與失敗處理。分開做 RGS 專頁和代理會重複維護授權、確認、存檔與 UI。採前者，不依模板名稱推斷。查核 [Jenkins 遠端 API](https://www.jenkins.io/doc/book/using/remote-access-api/) 的巢狀路徑。依截圖驗證參數，不把主機和密鑰寫進文件。

**分工**　PM 依序評估 project-work-governance、pm-expert、requirements-format、writing-plans、brainstorming，採前三者。工程評估 ponytail、test-driven-development、systematic-debugging、executing-plans、verification-before-completion，採 ponytail。QA 評估 playwright、playwright-interactive、screenshot、security-best-practices、verification-before-completion，採 playwright 與專案 Vitest。文件用 speak-human-tw。單一對話執行，不派外部模型。

**基線**　main 216f49d，PowerShell 5.1、Node 24.19.0，danger-full-access、never。讀寫限本專案，唯讀核對 AppData 模板的 F 與測試名稱。既有 artifacts.json 有 9 筆雜湊與檔案不符，保留原紀錄，不清理無關產物。

1. PM 核對 US-04-RGS、FR-RGS、工作規範與功能主檔，檢查差異後本機提交。
2. 工程依上述條件整合目錄解析、查詢與推送，QA 用模擬 Jenkins 核對兩段參數、排程、失敗及一般 Job 回歸，通過型別與測試後提交。
3. QA 操作 Chrome 的設定、當前填寫、手填、單列、批次及重讀。文件同步結果及限制後提交。無打包或遠端交付。

**補充決策**　使用者以兩份 Jenkins 畫面確認 Upload 與 Deployment 的參數。目錄型 Job 的 C 可留白，用 D 辨識。新增機器的既有必填檢查與機器總表同樣套用此條件。一般 Job 的別稱與參數維持原樣。

**本機驗收**　需求 a3d906f，程式及測試 4c6ca99。TypeScript 與 32 個測試檔共 272 項通過。以 auto-doc 同步 README 和追溯表。測試使用攔截的瀏覽器請求及 Vitest 的 Jenkins 替身，未讀取個人憑證，未向真實 Jenkins 推送。既有服務未重啟。測試產生的既有截圖已還原，最後一次在記憶體中檢查。原有 9 筆歷史清冊差異仍在，沒有新增快照或刪除舊檔。

| Chrome 操作 | 實際結果 |
| --- | --- |
| folder-uat | 設定支援兩種格式。S03 顯示 G 為 12;3、H 為 9，與核准的欄位配置一致。S09 可讀到兩個 Job 網址及四個參數，取消時未送出。失敗保留原值，批次繼續。另以本機模板 15 列的 C、D、F 配合合成版號，3 列雙 Job、12 列僅 Upload 都正確填寫。 |
| uat-settings、jenkins-template、fill-current-uat、su-excel-paste | 一般服務的連結、確認請求、欄位貼上、模板與瀏覽器憑證隔離、查詢失敗保留及重複 Job 通過。 |
| manual-rollback、rollback-compatibility、uat-version-warning、sit-version-gap | 手動查詢、DB 免退版、舊服務提示、H 高於 G、版本差距與延遲回應通過。 |
| machine | 原有機器新增、跨表對應和存檔通過。folder-uat 另驗證新增流程的一般 Job 阻擋空別稱、目錄型可留空。 |

## 2026-12-30　US-13／FR-VPN　啟動時顯示 OpenVPN 分享網址

**入口更新**　使用者指定分享網址印在 `啟動.bat`。以 b84ef89 為基線，無參數啟動沿用現有分享服務的監聽成功訊息與權限。只需本機時使用 `啟動.bat --local` 或 `npm start`。下方原驗收表記錄更改預設入口前的結果。

**入口實測**　於 `.playwright-cli/vpn-launch-qa` 使用隔離副本，既有 4173 持續運作。無參數執行 `啟動.bat` 時，同一個視窗印出本機與 VPN 的 4174 網址及本次帳密。從主機連到印出的 VPN 網址，匿名回應 401，登入回應 200，工作階段確認為分享模式。`--local` 只監聽 127.0.0.1 的 4175，未印分享資訊。測試程序已停止。型別檢查及 258 項測試通過。

**決策**　web／api，高風險，deep。使用者確認共用上版檔與模板，允許編輯、儲存、輸出，排除主機帳號。單一有界的啟動需求，修改點為 Windows 啟動與現有 Node 入口。沿用現有頁面和瀏覽器原生驗證，不設計新畫面，不進行網路管理、部署、即時協作或正式外部操作。依 [CEO v1.1](ceo-strategy-risk-report.md) 保留 P3 本機權限、驗證 P7，並以授權、分開的工作階段與 API 白名單約束 L1、L5。

**分工**　PM 採 project-work-governance、pm-expert、requirements-format，工程採 ponytail，QA／Security 用 Vitest、Chrome 實測，文件採 speak-human-tw。工程候選依序為 ponytail、verification-before-completion、test-driven-development、executing-plans、systematic-debugging，選最小變更並用既有測試流程驗收。無新視覺元件，沿用 S01、S02、S05、S08 及 v3.17。規劃和驗證均在目前對話內執行。

| 一年內同一小組偶爾分享 | 風險與維護 | 決策 |
| --- | --- | --- |
| 現有 Node 增加指定 IP 的受限入口 | 重用同一檔案服務，另測來源、驗證、授權與瀏覽器相容性。需信任 VPN、管理端及受邀同事 | 採用。主機操作者決定何時開放與停止 |
| 新增獨立網關及代理 | 仍需限制後端權限，另有服務、轉發規則、升級、監控和維護 | 在既有可信 VPN 內負擔較高。若需個別稽核或端對端 TLS 再評估 |

**執行與驗收**　PM 核對 US-13、FR-VPN 及工作規範後本地提交。工程交付啟動、網路與帳號隔離、IP 網頁相容性，通過型別和測試後提交。QA 核對本機啟動、選錯介面、密碼、跨來源、檔案與模板往返、預覽和複製，另記跨機可達性。若誤開權限立刻停止分享，改用 `npm start`。文件與驗收在 main 收尾，不推送。

**環境**　Windows PowerShell 5.1，Node 24.19.0，起點 main d4dec74。宿主 danger-full-access／never，工作限 D:\GED_Versioning_tools。已實測讀寫與程序啟動，跨機能力另驗。未啟動子 CLI 或調整模型。QA 只在 D:\GED_Versioning_tools\.playwright-cli\vpn-qa 內隔離測試資料，驗證後移除。原有工作樹、參考文件、使用者上版檔及憑證保持原狀。

### US-13 驗收紀錄

規劃 `7cde5d4`，實作和測試 `760a428`。QA 以 verification-before-completion 核對 `npm test` 31 檔 258 項及 `npm run typecheck` 通過，兩個批次檔在隔離副本實測。無新套件、安裝包或遠端發布。

| 範圍 | 操作及結果 |
| --- | --- |
| 啟動與停止 | Windows 實體網卡檢查辨識本地化別名的 OpenVPN Connect TAP。選用分享只監聽 loopback 和 VPN IPv4 的 4173，未綁 Radmin、乙太網路或萬用位址。另啟一般批次檔只監聽 loopback 4174，回應 200。停止兩個測試程序後兩埠均已釋放。 |
| 限制與錯誤 | 匿名 401。錯誤密碼、跨來源、錯誤主機、來源網段、主機 API、模板刪除及過期版本見[伺服器測試](../../tests/server/openvpn.test.ts)。多位址與無可用位址以資料測試，沒有中斷使用者 VPN。 |
| S01、S02、S05、S08 | Chrome 159，1440 × 960，主機經真實 VPN IP 自連。核對既有表格、停用狀態與 IP。兩個瀏覽器環境均可開啟已覆蓋的檔案及載入新模板，磁碟有備份，兩筆草稿重開保留。HTTP 觸發複製後備路徑，測試攔截寫入並核對文字。首次測試漏按取代確認，第二次在切換工單頁前檢查尚未渲染的卡片，修正測試步驟後通過。最終版用全新隔離資料再次通過。 |
| 未驗範圍 | 無第二台 VPN 電腦驗證實際路由、防火牆及用戶端互連，跨機驗收待補。未接觸正式 Jira、Jenkins 或私人檔案。 |

暫存目錄 `.playwright-cli/vpn-qa` 已清除。沿用既有功能主檔與本紀錄，未新增版本化快照。原有產物清單有六個檔案的雜湊已過期，均與本輪起點 d4dec74 相符。依類別與用途盤點每組最多三版，保留既有紀錄與檔案，未依失效清單清理。

## 2026-12-21　機器維護 v3.4（本機 Web，standard，中風險）

本次在同一編輯器做兩項位置明確的調整，沿用既有整包資料模型。使用者已確認沿用現有模板，C 別稱預填 QA 的 A 並可修改。沿用 CEO 報告 v1.0 的內部維護情境、瀏覽器與資料邊界，毋須新增外部服務。以一年維護期評估，沿用列序號並集中處理插列可避免更改檔案格式和搬移舊資料。另建 ID 對照層需同步修改匯入、模板及歷史檔，不採用。風險集中在插列時舊對應移位，以跨表及重開回歸控制。

| 使用情境 | 條件與預期行為 | 負責與驗證 |
| --- | --- | --- |
| US-M1　上版人員要就地補列，保留原順序 | FR-M1　在 QA ReleaseTRM、SIT_UAT、環境表右鍵或選列後按原新增鈕，可往上或往下插一列。未選列沿用附加。篩選時使用原索引並顯示新列。 | 前端處理 S02～04，QA 測首尾、鍵盤、取消、篩選、跨表指向和存檔重開。 |
| US-M2　維護人員要一次新增同一台機器，免重填三份資料 | FR-M2　模板下的「新增機器」先選目前區段，填 A、D，有腳本可填 C，無則寫入 N/A。第二步核對 C 別稱、D、腳本，補 B Weblogic 和 F UAT job。第三步按表填機器資訊，完成時只新增至有資料的表並連回新 SIT_UAT 列。每欄下方附例。 | 設計 S13 與 S10，前端串接。QA 測有無腳本、返回、重名、無區段、零或多表、取消及儲存。 |
| US-M3　維護人員要查所有機器與環境表的對應 | FR-M3　S14 由工作區即時彙整，提供環境對照與機器明細，保留一對多及本次不上版的列。 | [瀏覽器測試](../../tests/browser/machine-journey.cjs)涵蓋搜尋、篩選、展開、原表定位、修改後回映。 |

使用者已確認 v3.4，並補充 Upload 為 X 也不能退版。匯入、逐台編輯、明細和輸出均已核對。總表依目前模板和工作區資料建立，無須匯入 TabSetting。另完成啟動時中文顯示修正。[驗收紀錄與畫面](qa/machine-maintenance.md)

PM 按上述範圍檢查可操作設計與截圖，由使用者確認可見版本，再整合正式頁並以隔離瀏覽器覆驗。當前工作區在完成時才變更，手動儲存沿用既有流程。驗收不連真實 Jenkins、Jira，不修改使用者模板。各階段核對本地 main 的差異與測試，保留設計、驗收證據，不推送。

- 版本：v0.2（2026-12-01）｜模式：`build`｜深度：`standard`
- 本輪產出：第一可用版（模擬 Jenkins、確認稿 UI、`.gedrel` 存檔）
- 專案分類：`web`（本機網頁）＋`automation`（觸發 Jenkins，外部寫入）＋`data`（一次性匯入）
- 風險：`high`（外部寫入 UAT Jenkins、憑證處理、第三方雲端、單檔資料遺失）
- 變更面：瀏覽器 UI、本機服務 API、檔案儲存、Jenkins、Lark、匯入
- 依據文件：`request-prompt.md` v0.2、`ceo-strategy-risk-report.md` v1.0、`functional-requirements.md` v0.1、`user-stories.md` v0.1、`工作規範.md`

## 1. CEO 報告引用與決策影響

| 報告發現（v1.0） | 對規劃的影響 |
| --- | --- |
| P1 選路徑存檔只有 Chromium 支援 | 規範 Chrome／Edge；FR-1、FR-7 的降級行為；US-09 驗收含非 Chromium 下載退路 |
| P2 選到既有檔會先被清空 | FR-7：先序列化驗證再寫入、保留 `.bak`；US-09 |
| P3／P4 CORS 與 Jenkins 參數未知 | 採本機服務代為呼叫；US-04 預設 dry-run；真實觸發需 `工作規範.md` 已確認項目＋使用者授權 |
| P5／L2 Lark 需自建應用與資安許可 | US-10 為可關閉功能，排在最後，且在 O2 解決前只做模擬；App Secret 僅環境變數 |
| P6 表格元件授權 | 排除 Handsontable；以 spike（T1）在 Jspreadsheet CE、Tabulator、Univer 中擇一 |
| L1 明文帳密 | 匯入不讀憑證、存檔不含憑證；建議輪替密碼 |
| P8 單檔 schema 升級 | schema 版本＋遷移＋舊檔測試納入 DoD |

## 2. 方案比較（風險規避優先，再比後期維護成本）

共同期間：3 年；規模：1~3 位使用者、約 36 個環境／980 列、每週數次上版；估算為相對值（1=低、5=高），尚未用實測驗證。

| 方案 | 需求涵蓋與限制 | 規避／殘留風險 | 後期維護成本（3 年） | 結論 |
| --- | --- | --- | --- | --- |
| **A. 本機服務(Node)＋瀏覽器畫面(TypeScript)** | 涵蓋全部需求；選路徑需 Chrome／Edge；Jenkins 與 Lark 由本機服務處理 | 規避 CORS 與 Secret 外洩；殘留：瀏覽器支援差異、需自行啟動服務 | **2**：單一語言、相依少（Node 內建 `fetch`/`FormData`/`Blob`，不必引入 HTTP 框架）；升級＝更新 Node 與少數套件 | **採用**（亦為使用者決策 D1） |
| B. 純靜態網頁（無後端） | 無法穩定呼叫 Jenkins（CORS）、App Secret 無處安放 | 不能規避 P3、P5 | 1（但功能不達） | 不採用：不滿足 R2.5、R5.5 |
| C. Electron 桌面 App | 涵蓋全部需求；不受 CORS 限制 | 殘留：封裝、簽章、自動更新與 Chromium 版本追蹤 | 4：多一層封裝與安全更新負擔 | 不採用（使用者選擇本機網頁） |
| D. Python 後端＋網頁前端 | 涵蓋 | 需要兩種語言與兩套相依管理 | 3 | 不採用：維護人力技能分散 |
| E. 繼續使用 Google Sheet 並補 Apps Script | 不能選本機路徑、公式脆弱、需明文憑證 | 不能規避 L1 | 4 | 不採用：正是本次要取代的對象 |

**選定**：A。保留需求：全部 R1~R5、D1~D3。拒絕理由已逐項記錄。

**前端元件候選（待 spike T1 定案）**

| 候選 | 授權 | 剪貼簿貼上 | 備註 |
| --- | --- | --- | --- |
| Jspreadsheet CE | MIT | 支援 Excel 複製貼上 | 輕量；需驗證多列多欄與儲存格換行 |
| Tabulator | MIT | 需驗證 | 資料表型，Excel 式選取需驗證 |
| Univer（開源核心） | Apache-2.0 | 支援 | 功能最完整但最重；注意商用外掛不在開源範圍 |
| Handsontable | 專有 | — | **排除**：商業用途須購買 |
| AG Grid Community | MIT | 剪貼簿為 Enterprise 功能（待再核對） | **預設排除** |

## 3. Definition of Ready（DoR）

| 項目 | 狀態 |
| --- | --- |
| 目標、受影響範圍 | 已知（request-prompt v0.3） |
| 需求整合提示已確認 | 已確認 v0.1；D4~D9 已由使用者回覆；v0.3 尚待 U3b／U8／U10／U11／U12 |
| CEO 報告 | `usable`（v1.0） |
| User Story／條件式需求 | 已撰寫（本輪） |
| 設計基線 | HTML v1.1 Glassmorphism（雜湊 `DA4F833B8E0AC572`）**已確認**（2026-12-01「這個版本可以」） |
| 真實黃金樣本 | **已有 2 份**（TRM-42634、TRM-43491）：本機 `參考文件/golden/`（被 git 忽略，入庫前須去識別化）；比對規則待 U10 |
| Jenkins 參數 | 已知 `BUILD_NUMBER`、`LIST_FILE`；驗證／crumb／多腳本格式待 U3b |
| Lark 應用資料 | **尚無**（U8） |

**結論**：設計閘門已過。本輪交付第一可用版（模擬推送）。xlsx／Google Sheet 一次性匯入已接。真實 Jenkins／Lark／黃金樣本仍待 U3b／U8／U10。

## 4. 角色與 Skill 路徑（Team Route）

- **角色**：PM（總監）、CEO（報告）、UI/UX Designer、Lead Developer、Frontend、Backend、QA/Security、Release Engineer（本機啟動與封裝）、Technical Writer（操作手冊）。
- **Skill**：`project-work-governance`、`pm-expert`、`requirements-format`、`ui-ux-designer`（Top 5 風格）、`html-mockup-sketcher`（HTML 設計）、`ui-component-demo`（Excel 式表格行為對照）、`playwright`（使用者旅程）、`security-best-practices`（憑證與本機服務）、`test-driven-development`。
- **略過**：無 Video Animator；無 Steam；`figma` 系列（無 Figma 來源）。

## 5. 工作分解（WBS）

| # | 工作 | 負責 | 依賴 | 驗證 | 閘門／備註 |
| --- | --- | --- | --- | --- | --- |
| W0 | UI/UX：Top 5 風格推薦，等待使用者選擇 | UI/UX | 規劃文件 | 使用者選定 | **下一步（需使用者）** |
| W1 | Spike T1：貼上 Jira 表格到候選表格元件（以真實樣本）並選型 | Frontend | 真實樣本 | 貼上 143 列、多行儲存格、保留區段列 | 結果決定元件 |
| W2 | Spike T2：Jenkins dry-run 與模擬伺服器；取得 `api/json` 讀取最新建置號 | Backend | U3b | 模擬伺服器契約測試 | 真實觸發另需授權 |
| W3 | Spike T3：Lark OAuth 與 `upload_all` 模擬 | Backend | U8 | 模擬伺服器契約測試 | 真實上傳另需授權 |
| W4 | 資料模型與存檔 schema（v1）、遷移框架、`.gedrel` 讀寫、`.bak` | Lead Dev | FR-7 | 單元測試＋往返測試＋壞檔測試 | 無 UI 依賴 |
| W5 | 純函式：F 欄解析、SIT 版號帶出、同名 SIT job 比對、輸出引擎與模板 | Lead Dev | FR-2、3、6 | 黃金樣本比對（統一換行後） | 樣本已有；待 U10 |
| W6 | 匯入器（xlsx，只讀，不含憑證）＋匯入報告 | Backend | FR-9 | 以參考檔比對：36 環境、約 980 列、96 對應 | 參考檔不入庫（已 ignore） |
| W7 | HTML 設計（含全部畫面、狀態、流程路徑圖） | UI/UX | W0 | 使用者確認＋PM 通過 | **UI 實作閘門** |
| W8 | UI 實作：五個分頁、存檔列、輸出頁、設定頁 | Frontend | W1、W4、W5、W7 | 元件測試＋畫面比對 | |
| W9 | UAT 推送（dry-run → 真實） | Backend＋Frontend | W2、U3b、`工作規範.md` 已確認項目 | 契約測試、重複觸發保護、紀錄 | 真實觸發需使用者明確授權 |
| W10 | Lark 保存 | Backend＋Frontend | W3、U8 | 契約測試、失敗不影響本機存檔 | 可關閉 |
| W11 | 啟動與封裝（`啟動.bat`、`npm start`）、操作手冊 | Release／Writer | W8 | 乾淨機器 smoke test | |
| W12 | QA：資安審查、使用者旅程驗收、設計對照 | QA | 全部 | 見 §6 | 最終驗收 |

## 6. 最終驗收旅程（草案，QA 規劃用）

1. **完整上版旅程**：新建檔 → 貼上真實 TRM → 檢查 F 欄 → SIT_UAT 勾選本次機器 → dry-run 推送其中 2 台 → 新增 1 台後再推 → 輸出預覽 → 複製 → 貼進 Jira 沙盒比對 → 另存到自選路徑。
2. **維護旅程**：新增 `CN Farm8`（含複製既有環境）、新增機器列、修改別稱、確認輸出變化；嘗試建立 `ABC Farm1`（應被拒絕）。
3. **開檔旅程**：關閉瀏覽器 → 開啟舊檔 → 覆蓋存檔 → 檢查 `.bak`；開啟舊版 schema 檔；開啟損毀檔。
4. **匯入旅程**：匯入參考檔 → 檢視匯入報告（重複別稱處理）→ 確認統計 → 檢查無憑證進入檔案。
5. **Lark 旅程**（模擬）：啟用 → 授權 → 上傳 → 失敗（授權逾期）→ 本機存檔不受影響。
6. **安全旅程**：搜尋存檔、日誌、`.bak`，確認無 Token／密碼；以非本機位址連線應被拒絕。

## 7. Definition of Done（DoD）

- 每個功能對應至少一則 User Story 與條件式需求（追溯矩陣由 QA 產出）。
- 黃金樣本：至少 3 份真實 TRM 的輸出與現行 Sheet **逐字一致**（含空白與換行規則）。
- 所有計算欄位為純函式並有單元測試；存檔往返無差異；舊 schema 可載入。
- 憑證掃描：存檔、日誌、`.bak`、匯入報告皆無憑證。
- 真實 Jenkins／Lark 動作僅在 `工作規範.md` 已確認項目＋使用者明確授權後執行。
- 設計：HTML 設計由使用者確認；產品畫面與確認版本比對無未解差異；文字對比符合標準。
- 文件：README／操作手冊與實作相符，無未完成功能的承諾。
- 每個完成階段已建立本地 Git commit。

## 8. 待決項（需使用者）

| ID | 需要什麼 | 影響 |
| --- | --- | --- |
| U3b | Jenkins 驗證方式（帳號＋API Token？是否需 crumb？）、`LIST_FILE` 多腳本是否逗號相連、`N/A` 時傳空字串是否可行 | 真實 UAT 推送 |
| U8 | 誰建立 Lark 自建應用（App ID／Secret、redirect 白名單）、資安是否許可、同名檔案預設另存新檔 | Lark 保存 |
| U10 | 黃金樣本比對採「統一換行、移除重複空白行」，並修正 `U1` 前置空格 | 輸出驗收 |
| U11 | 有版號但未推 UAT 的列（如 LGS Patch DB）：已依 D21 移除「本次不上版」勾選，保留警示與輸出阻擋 | SIT_UAT 與輸出 |
| U12 | Jira 描述欄字元上限（預設 32,767）與是否接受依環境分別複製 | 輸出長度 |
| UI | 設計稿 v1.1 已確認 | 產品畫面須對照確認稿 |

## 9. 紀錄

| 日期 | 內容 |
| --- | --- |
| 2026-11-18 | 建立；方案 A 採用；等待 U3／U4／U5／U8／U9 與風格選擇。 |
| 2026-11-18 | 併入使用者回覆 D4~D9 與兩份真實樣本；U3／U4／U5／U9 關閉，新增 U3b／U10~U12；仍待 U8 與風格選擇。 |
| 2026-11-18 | 併入 D17（腳本依 Farm 勾選環境）與 D18（預設模板、貼上取代整區）；設計稿新增 S12 腳本環境對話框、模板按鈕、表頭列處理；待使用者視覺確認。 |
| 2026-11-18 | 併入 D19：SIT_UAT 與環境表預設內容取自指定 Sheet（96 列／36 表／1,001 列，全數對得上，0 筆不匹配）；設計稿改用真實資料並遮罩網址；種子檔（含真實網址）放 參考文件/seed/（被 git 忽略）。 |
| 2026-11-18 | 併入 D20、D21：設計稿 v0.3（SIT_UAT 少兩欄、環境表新增「支援退版」、腳本環境對話框改依環境表對應）；預設內容中 35 個機器列（33 個環境表）為不支援退版。待使用者視覺確認。 |
| 2026-11-18 | 併入 D22：腳本環境對話框每個勾選環境可編輯腳本文字；設計稿 v0.4；待使用者視覺確認。 |
| 2026-11-18 | 併入 D23、D24：設計稿 v0.5（DB 類無腳本警示；上版日期欄改為「此次需上版」）；待使用者視覺確認。 |
| 2026-11-18 | 併入 D25、D26：設計稿 v0.6；待使用者視覺確認。 |
| 2026-11-23 | 併入 D27：設計稿 v0.7（欄寬拖曳）；待使用者視覺確認。 |
| 2026-11-23 | 設計稿 v0.9：D28～D31；待使用者視覺確認。 |
| 2026-11-23 | 左側選單與導覽文案改為「QA ReleaseTRM」（D30 延續）。 |
| 2026-11-23 | 設計稿 v0.10：D32；待使用者視覺確認。 |
| 2026-11-23 | D32 補充：手動填 UAT No. 後狀態／操作改為「已填 UAT No.」。 |
| 2026-11-23 | 設計稿 v0.11：D33；待使用者視覺確認。 |
| 2026-11-23 | 使用者選定 HarmonyOS（casper-app-harmonyos）；已 export 參考並重做設計稿 v1.0；待視覺確認。 |
| 2026-11-23 | 使用者確認設計；SIT_UAT「再次推送…」改為 .btn.republish 藍框淺藍底。設計狀態 confirmed。 |
| 2026-12-01 | 使用者要求風格重選。沿用 CEO 報告 v1.0。已產出全來源 Top 15（`style-selection.json`／`style-selection-checked.json`，15／15 通過）。 |
| 2026-12-01 | 使用者選定 Glassmorphism＋官方示例 DataPulse。設計稿 v1.1 已重繪，待視覺確認。 |
| 2026-12-01 | 使用者確認 v1.1。T1 採用確認稿的 vanilla 表格（contenteditable＋純文字貼上），不引入 Handsontable。真實 Jenkins 仍須 `工作規範.md` 已確認流程＋授權；本版預設模擬伺服器。Lark 延後（D12）。 |
| 2026-12-01 | 第一可用版落地：`app/`＋`src/`＋`npm test`。xlsx 匯入、黃金樣本、真實 Jenkins、Lark 仍不在本版。 |

## D39｜Header 檔案操作（2026-12-02）

- 分類：web＋本機檔案 API／medium／standard。固定目錄屬有界持久化調整；覆蓋需確認、保留備份，開發不操作使用者檔案。
- 範圍：Header 儲存、開啟舊檔、另存新檔及相關 Popup。需求已明確指向同一檔案工作流，沿用原 US-09；不再增加需求提示詞確認。
- 模型／權限：全域設定 gpt-6-astra、xhigh；執行中模型識別無可讀 metadata，未宣稱已切換。宿主有效權限 danger-full-access／approval never；只修改本專案，無外部模型呼叫、無跨廠商派工。
- 已讀治理與 CEO：ceo-strategy-risk-report.md v1.0（2026-11-18），PM 判定本次範圍可沿用。市場／策略仍為內部上版人員保存與重用資料；P2/P8 要求資料完整性與可讀回，L1/L5 要求憑證及資料不外洩。本次不沿用瀏覽器 picker 支援或外部法律／平台時效性主張作新決策，不引進外部服務或套件。
- 選案：共同維護期為未來一年、單機使用。保留系統 picker 仍允許改目錄且需維護 Windows 視窗焦點，不滿足需求；瀏覽器 File System Access 需額外授權及相容分支；採用既有 Node 服務列檔／讀寫＋原生 select／input，無新增產品相依套件，測試與備份可沿用，預期維護成本最低。
- DoR：D39／US-09 已明確；沿用 Glassmorphism v1.1。新版 S08 HTML v1.2 尚待 PM 渲染檢查及使用者確認，前端依賴範圍保持未實作。
- Team Route：PM（project-work-governance、pm-expert、requirements-format）；UI/UX（html-mockup-sketcher、ui-component-demo、speak-human-tw、taste-skill）；Frontend／Backend（後續 ponytail）；QA（playwright、後續 verification-before-completion）；Writer 隨階段同步。角色在本會話串行工作，未另派模型。
- Top 5：PM＝governance、pm-expert、requirements-format、brainstorming、writing-plans（選前三，需求已有明確局部目標）；Designer＝html-mockup-sketcher、ui-component-demo、speak-human-tw、taste-skill、impeccable（前四用於設計，impeccable 留產品覆核）；工程＝ponytail、test-driven-development、verification-before-completion、systematic-debugging、playwright（本階段不實作產品）；QA＝playwright、verification-before-completion、ui-component-demo、taste-skill、security-best-practices（選真實渲染／流程驗證）。CEO 無新增研究，既有四主題涵蓋本次；Release 無部署或打包需求。

| 階段／負責 | 產出及依賴 | 驗證／提交點 |
| --- | --- | --- |
| PM／UI/UX | D39、US-09；canonical HTML S08-open/save/overwrite＋流程圖，沿用 GED SVG、既有 tokens | 實際渲染、必要狀態、PM 對照；只提交本輪差異 |
| 使用者視覺確認 | v1.2 S08 畫面與內容 hash | 未收到確認前不改產品 UI |
| Backend／Frontend | 固定目錄 API；下拉清單；固定副檔名；衝突回應後才確認覆蓋 | 目錄邊界／檔名／備份／衝突測試、typecheck、必要 smoke；本地提交 |
| UI/UX／QA／Writer | 同版設計產品覆核、US-09 追溯及文件 | 實機新增→開啟→編輯→儲存→刷新再開；另存同名取消／覆蓋；本地提交 |

- 真實旅程計畫：首次空目錄；建新檔；多檔下拉選取但不自動載入；搜尋無結果；開檔未存提示；另存同名取消後內容不變；確認覆蓋後備份可讀；清單過期衝突；非法路徑／檔名；讀寫失敗仍保留目前資料與 dirty。不觸發 Jenkins。
- 暫存：`.playwright-cli/history-task-baseline/` 保存本輪前差異基準，用於只提交本輪 hunks；完成並驗證 Git 後清理。專用瀏覽器 session `ged-history`，預覽只服務 design/，127.0.0.1:8765。不對外提供原始碼或參考資料。
- 舊截圖未完整登錄版本歸屬，保留既有證據；本次只登錄可辨識的 S08 v1.2 批次，不宣稱全庫留存稽核完成。

### D39 設計階段驗證

- 已產出 canonical v1.2、S08 必要狀態及可點選流程；speak-human-tw、Taste、PM 需求覆蓋檢查通過。
- Playwright Chromium 實際操作下拉選取、明確開啟、未存提示、儲存、同名確認、返回修改、空／無結果／讀取失敗、欄位驗證、模擬讀寫失敗、焦點循環及 1280px 長名稱。畫面證據見 design/design-handoff.md。
- 已向使用者提出 v1.2 視覺確認，未取得回覆前不實作受影響產品 UI。未執行 npm test/typecheck：此階段只有設計與文件，產品程式無本輪修改；後端測試及實際產品旅程仍待辦。
- 庫存限制：舊截圖版次／目的未完整登錄，保留原檔；本輪 inventory 僅涵蓋可辨識的 S08 v1.2，不宣稱已完成全庫清理。

2026-12-02 補充：使用者改為只保留 Header 開啟／儲存，另存行為併入儲存，Popup 同名。D39／US-09 與 canonical HTML 已同步 v1.3，30 項設計檢查通過，待視覺確認。非視覺檔案 helper 及測試可獨立進行；API 契約與 UI 必須同時接線，避免破壞舊版使用。

2026-12-02：v1.4 加上儲存名稱即時碰撞提示，33 項設計檢查通過。獨立後端 helper（尚未接 API/UI）：固定目錄與寫入保護相關 22 項測試及 typecheck 通過；v1.4 待使用者確認。

2026-12-02：v1.5 新增檔名快速選單，PM 覆核及 37 項設計檢查通過，awaiting-user-confirmation。後端已補拒絕 hardlink 跳脫，新增案例先紅後綠（18+2 項通過）。

## v1.6｜已確認，直接實作（2026-12-02）

- 使用者確認：「快速選單寬度與輸入框同寬，可以直接實作」。本指示授權精確寬度修正及產品實作，不再重複詢問。
- HTML SHA-256 `4B502ACA699E578EAEAAE4D522A034602438EB723C0284BDCA2F13614329C614`；status **confirmed**。同一 CSS Grid 第一欄容納 input 與 listbox，suffix 位於第二欄，確保同寬／同左緣。
- PM 覆核 passed；本次只改指定寬度，v1.5 37 項互動證據適用未改行為。Playwright 已量測寬度／左緣相等並留圖 screenshots/v16-S08-suggestions.png；此為使用者明確要求的修正，不進行額外自主美化。
- Canonical 實作目標：app/index.html；API src/server/index.ts 接 versionHistory.ts；不帶入任何 historyDemo 或設計工具。下個階段執行實際新增→重開→更新／另名→同名取消／覆蓋與失敗恢復。

## D39 產品實作與收尾（2026-12-02）

- 路線：在既有 checkout 實作；設計／檔案 helper 階段本地提交 1e5ba38，產品接線階段僅提交本次差異，保留開始前的未提交工作。
- v1.6 已直接授權；使用者後續指定單一關鍵字下拉選單，PM 更新需求、UI/UX 同步 canonical v1.7、6 項設計互動與渲染覆核後套用，無額外風格提案。
- 工程：GET /api/history、POST /api/open {name}、POST /api/save {name,doc,overwrite}；只接受布林 true 作覆蓋確認，固定目錄與名稱正規化，原子防同名競態；保留 AppData 備份。
- QA／UI/UX：真實新增、重開、同名返回／取消／覆蓋、關鍵字選取、過期清單、鍵盤焦點、錯誤恢復及備份；細節見 qa/history-acceptance.md。產品不含新增的設計模擬或狀態切換控制。
- 發現／修正：H01 格式不完整文件套用失敗會留下部分變更，補交易式回復並重設環境索引；H02 關鍵字選單 blur 收合讓取消按鈕位移，改在 body click 收合。保留失敗證據與回驗，不新增外部操作。測試啟動競態及 route 清除競態屬 harness 問題，分別等待 session ready、等待延遲回應後再移除攔截。
- Skill 使用：沿用 orchestrator、治理、設計、文案、Playwright、TDD；收尾加 impeccable、systematic-debugging 與 verification-before-completion。未修改任何 Skill，三端轉換不適用。
- 產物保留：本次 S08 截圖保留 v1.5～v1.7，v1.2～v1.4 由 1e5ba38 復原；既有更早素材的來源／依賴未完全盤點，不擅自刪除。
