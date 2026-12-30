# CEO 策略與風險報告 — GED 上版工具

- 報告版本：v1.1（2026-12-30，補充 OpenVPN 分享，原 v1.0 保留）
- 擁有者：CEO 角色；審閱：PM（確認四項主題皆有涵蓋）
- 範圍：以本機網頁取代 Google Sheet 的上版作業工具（TRM → SIT → UAT → 正式環境輸出）；內部、非商業用途
- 對應需求提示：`request-prompt.md` v0.2
- PM 判定：`usable`（有三個已登錄的待決項，見 §6；它們限制 Jenkins 與 Lark 細節，不阻擋 TRM 編輯、環境表、輸出與本機存檔的規劃）

## v1.1　內部分享決策（CEO／PM，2026-12-30）

- 內部需求與策略。使用者希望同事直接用 IP 操作現有工具，確認共用檔案與模板，排除主機帳號。沿用現有 Windows 主機和瀏覽器，免逐台安裝或傳送副本。沒有新增雲端、對外發行或購買服務需求。
- 平台。實機同時有 OpenVPN、Radmin 和乙太網路，選錯網卡會擴大存取範圍。工程需依[介面描述及狀態](https://learn.microsoft.com/en-us/powershell/module/netadapter/get-netadapter?view=windowsserver2025-ps)辨識，另開受限服務，保留 P3 的本機帳號邊界。[VPN 可能隔離用戶端](https://openvpn.net/as-docs/tutorials/tutorial--block-traffic-between-clients/)，跨機可達性由網管確認。IP 網頁須實測 P7 剪貼簿和 [randomUUID 安全環境限制](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID)。
- 機密與授權。L1、L5、L6 仍適用。共用內容可能含內部網址、姓名和單號，僅限可互相信任、獲准讀寫全部共用檔案的團隊。[HTTP Basic](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Authentication) 本身不加密，僅適用可信的 VPN 全程與管理端。主機操作者保管本次密碼，無法確認資料分享權限、網路可信度或需要個人稽核時維持本機使用。未審核組織政策或新增地區的法規適用性。以上平台資料於 2026-12-30 核對。

## 1. 市場調查（內部使用者與現有替代方案）

**事實（取自參考表比對）**

- 使用者是負責上版的人員；現況是一份約 45 個頁籤的 Google Sheet，靠 `QUERY`／`ARRAYFORMULA`／`INDIRECT` 與 Apps Script JSON 運作。
- 規模：`ReleaseTRM` 約 78 個 job；`SIT_UAT` 約 96 列對應；環境表約 35 個（`CN/VN/OTHER × Farm1~7、B2B、FarmS1、FarmS2、FarmH1`＋`DCS`、`DCS PCSO`、`Lotto PCSO`）。
- 現況痛點（由結構推得，待使用者驗證）：公式脆弱（`TabSetting` 為 SIT job × 環境的大矩陣）、新增 Farm 需照「加新Farm流程」手動複製頁籤、明文帳密存於表內、退版號採 `UAT 號 −1` 的推算、無法選擇存檔位置。

**現有替代方案**

| 方案 | 說明 | 結論 |
| --- | --- | --- |
| 維持 Google Sheet | 零開發成本 | 不符合「可維護」與 API 安全需求；已是本次要取代的對象 |
| Jenkins 原生「Build with Parameters」 | 只能逐一開頁填寫 | 無法產生 Jira 輸出，也沒有 TRM 對應 |
| 市面上的發版管理平台 | 不涵蓋 Jira Wiki 模板與公司專屬 SIT/UAT/PROD 對照 | 不採用 |

**差異化價值**：一份工具同時完成「貼 TRM → 版號整併 → 手動逐台推 UAT → 一鍵產出 Jira 輸出 → 存檔」。不虛構市場規模或營收。

**不確定性**：實際每次上版的耗時與出錯點尚無量測數據（見成功指標）。

## 2. 商業策略

- 目標：減少人工整理與貼錯風險；讓環境表／機器／別稱可由使用者自行維護，而非改公式。
- 優先順序：①輸出正確（與現行 Sheet 逐字相同）②存檔不遺失 ③TRM 編輯與整併 ④Jenkins 手動觸發 ⑤Lark 保存。
- 範圍界線：不自動整批上版；不取代 Jenkins；不處理正式環境的真實部署（只產出 Jira 內容）。
- 可行性與資源：單一維護者即可維護的技術棧（TypeScript 單語言、相依套件最少）。
- 成功指標（建議，待使用者同意）：①10 份歷史 TRM 以新工具產出的 Jira 文字與 Sheet 結果逐字一致；②新增一個 Farm 環境在 5 分鐘內可由使用者自行完成；③開檔／存檔往返無資料差異；④任何一次 Jenkins 觸發都需人員按鈕，且 100% 留下觸發紀錄。

## 3. 平台重大風險

| ID | 風險 | 事實／來源（檢查日 2026-11-18） | 可能性／影響 | 規避或緩解 | 備援 | 負責 |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | 瀏覽器「選路徑另存／開檔」只有 Chromium 支援 | `showSaveFilePicker` 僅 Chrome／Edge 86+ 與 Opera；Firefox、Safari 不支援（[Can I use](https://caniuse.com/mdn-api_window_showsavefilepicker)、[MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/showSaveFilePicker)） | 中／中 | 規範使用 Chrome 或 Edge；偵測不到時退為「下載檔案」並提示限制 | 下載＋手動選位置 | Tech Lead |
| P2 | 選到既有檔案時瀏覽器會先清空再寫入，寫入失敗會留下空檔 | [PWA 說明](https://progressivewebapps.com/capabilities/file-system/) | 低／高 | 先在記憶體序列化並驗證，再開啟選擇器；覆蓋前自動保留 `.bak` | 自動備份副本 | Tech Lead |
| P3 | 瀏覽器直接呼叫內網 Jenkins 會被 CORS／驗證擋下 | 設計推論（Jenkins 預設不回 CORS 標頭）；需以 spike 驗證 | 高／高 | 本機 Node 服務代為呼叫；只綁 `127.0.0.1`；Token 僅在服務端記憶體 | 手動開 K 欄網址填寫 | Backend |
| P4 | Jenkins 驗證與 CSRF crumb、參數名稱未知 | 尚無 UAT job 參數資料（待辦 U3） | 高／高 | 先做 dry-run 與模擬伺服器；取得參數名稱後才開真實呼叫 | 保留「開啟 K 網址」按鈕 | Backend |
| P5 | Lark 保存需要自建應用與 OAuth | OAuth code→`user_access_token` 於 `open.larksuite.com`；redirect URL 必須在應用白名單且完全一致；token 有效期見回應（範例 7200 秒），refresh token 需 offline 權限；`upload_all` 單檔上限 20 MB、需上傳到「我的空間」權限範圍（[取得 token](https://open.larksuite.com/document/uAjLw4CM/ukTMukTMukTM/authentication-management/access-token/get-user-access-token)、[上傳檔案](https://open.larksuite.com/document/server-docs/docs/drive-v1/upload/upload_all)、[Redirect URLs](https://open.larksuite.com/document/server-docs/getting-started/authen-v1/redirect-urls)） | 中／中 | 功能開關；App Secret 只在本機服務環境變數；token 僅放記憶體，不寫檔 | 本機存檔或手動拖曳上傳 | CEO／Backend |
| P6 | 「Excel 式」表格元件的授權與維護成本 | Handsontable 為專有授權，商業用途須購買（[授權](https://handsontable.com/docs/javascript-data-grid/software-license/)）→ 排除。AG Grid Community 為 MIT，但剪貼簿功能為 Enterprise（搜尋摘要，選型前須再核對）。Jspreadsheet CE：MIT、支援與 Excel 複製貼上（[GitHub](http://github.com/jspreadsheet/ce)）。Univer：Apache-2.0，核心開源，另有商用外掛（[GitHub](https://github.com/dream-num/univer/)） | 中／中 | 以 spike 比較 Jspreadsheet CE、Tabulator、Univer 對「貼上 Jira 表格內容」的實測；只用 MIT／Apache 元件 | 自行以 `contenteditable`／簡易表格實作（成本較高） | Tech Lead |
| P7 | 剪貼簿 API 需要安全情境；Firefox 只能用快捷鍵貼上 | [Univer 文件](https://docs.univer.ai/guides/sheets/features/core/clipboard) | 低／低 | 以 `http://localhost` 或 `127.0.0.1` 服務（視為安全情境，需在 spike 實測） | 規範使用 Chrome／Edge | Frontend |
| P8 | 單一檔案內含所有資料，存檔格式未來升級可能破壞舊檔 | 設計風險 | 中／高 | schema 版本欄位＋遷移函式＋舊檔讀取測試 | 開檔前自動備份 | Tech Lead |

## 4. 法律與合規風險

> 本節是風險盤點，不是法律意見；需要合規判斷之處標為「待有資格者審查」。

| ID | 主題 | 評估 | 緩解 | 狀態 |
| --- | --- | --- | --- | --- |
| L1 | 機密資料（帳密） | 參考表內有**明文 Jenkins 帳號與密碼**與內部主機網址，屬資安事故風險 | 已把參考檔加入 `.gitignore`；工具不存任何憑證於檔案；**建議使用者在完成遷移後輪替該密碼並移除表內明文** | 已緩解（工具側）；輪替待使用者決定 |
| L2 | 第三方雲端（Lark Suite，新加坡區網域 `sg.larksuite.com`）存放上版資料 | 上版資料含機器名、版號、內部 Jenkins 網址；公司資安／資料政策是否允許，無法由程式判斷 | 預設關閉；啟用前須使用者確認；只上傳使用者明確按下的檔案；可選擇匯出時遮罩內部網址（提案） | **待有資格者確認（U8）** |
| L3 | 開源授權 | 規劃採 MIT／Apache-2.0 元件；Handsontable 商用需付費授權，已排除 | 依賴清單記錄授權；發行時附授權聲明 | 已規劃 |
| L4 | 平台／契約條款 | Lark 開放平台、Jenkins 內部使用條款；工具僅用其公開 API | 遵守速率限制（upload_all 5 QPS） | 已規劃 |
| L5 | 個資 | TRM 內容可能含人名與 Jira 單號；不應含客戶個資 | 日誌不記錄 TRM 內容；匯出前提示 | 已規劃 |
| L6 | 受管制活動 | 上版對象為博彩相關系統，營運地區可能有變更管理或稽核要求（CN/VN/OTHER） | 工具保留「觸發紀錄」與存檔版本以便稽核；是否符合各地規定須由合規人員確認 | 待有資格者確認 |

## 5. 建議方向

1. 採「本機服務＋瀏覽器畫面」的單語言 TypeScript 方案，相依套件最少。
2. 先做 spike 驗證三件事：貼上 Jira 表格、Jenkins 呼叫（dry-run）、Lark 上傳（模擬）。
3. 先落地「與現行 Sheet 逐字一致的 Jira 輸出」，作為驗收基準。

## 6. 待決項與殘餘風險

| ID | 內容 | 影響的規劃決策 | 擁有者 |
| --- | --- | --- | --- |
| O1（=U3） | UAT Jenkins job 的參數名稱、驗證方式、是否需 crumb | US-04 真實觸發；暫以 dry-run 規劃 | 使用者提供資料 |
| O2（=U8） | Lark 自建應用（App ID／Secret／權限／Redirect URL）與資安許可、同名檔案處理 | US-10 | 使用者／資安 |
| O3 | L6 合規審查 | 稽核紀錄範圍 | 使用者／合規 |

**殘餘風險**：Jenkins 與 Lark 的真實行為尚未以實機驗證；任何成本估算皆為相對估算。

## 7. 檢查紀錄

| 日期 | 內容 |
| --- | --- |
| 2026-11-18 | 建立 v1.0；已查證 Lark OAuth／上傳 API、File System Access 瀏覽器支援、表格元件授權；Jenkins 行為尚待實機 spike。 |
