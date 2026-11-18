# 需求整合提示（Request Prompt）— GED 上版工具

- 版本：v0.2
- 狀態：v0.1 範圍已由使用者確認（見 §8）；v0.2 新增 R5.5（Lark 雲端保存）與 U2/U6/U7 決策，R5.5 的細節待使用者回覆 §5 的 U3、U8 後定稿。實作前仍須通過 UI/UX 設計確認與外部寫入授權閘門。
- 建立日期：2026-11-18
- 專案根目錄：`C:\Users\aycs5\Desktop\project\GED上版工具`
- 來源：使用者訊息 M1（2026-11-18 15:42）＋參考 Google Sheet（已下載比對）＋`參考文件/上版jenkins 對照表UAT Rollback.xlsx`（本機副本，內含明文帳密，已加入 `.gitignore`，內容不得複製進任何文件）
- 工作模式：`plan`（本輪只做規劃與文件，不寫產品程式）

---

## 1. 一句話目標（G0）

做一支**可維護、可長期使用的「上版本工具」程式**，取代目前以 Google Sheet 完成的 TRM → SIT → UAT → 正式環境上版作業；工具要能：貼上 Jira TRM 內容、對應 SIT/UAT/正式機器與版號、（以手動按鈕）觸發 Jenkins 將版本推到 UAT、並輸出可直接貼進 Jira 的 Wiki 格式內容；且每次輸入都能存檔、另存、開舊檔。

## 2. 完整需求（以使用者原話為準，依頁籤整理）

### 2.1 ReleaseTRM（對應 Sheet 頁籤 `ReleaseTRM`）

| ID | 需求 |
| --- | --- |
| R1.1 | 編輯器採 Excel 式操作，可直接貼上（含複製格式）。 |
| R1.2 | `A1` 貼上 QA 提供的 Jira **TRM 單號**。 |
| R1.3 | 從第 2 列起貼上 Jira 內的格式內容（使用者原話為「B2 開始」；與參考表實際版面不一致，見 §5 U1）。 |
| R1.4 | A 欄：以 `Dev` 開頭的皆為**開發機器（DEV job）名稱**。 |
| R1.5 | B 欄：**版本號**（DEV BUILD #）。 |
| R1.6 | C 欄：該列可能有的 **Script**；若該列為 `N/A` 代表**不會有腳本**。 |
| R1.7 | D 欄：對照的 **SIT 機器名稱**（SIT job）。 |
| R1.8 | E 欄：**SIT 版本號**（可能含多組號碼，以空白間隔）。 |
| R1.9 | F 欄（計算欄）：取 E 欄**最後一組號碼**（以空白分隔，最後一個數字為最終版本）。 |
| R1.10 | 此頁籤內容**可維護**（可編輯、新增/刪除/調整列）。 |

### 2.2 SIT_UAT（對應 `SIT_UAT`）

| ID | 需求 |
| --- | --- |
| R2.1 | 此表**取決於 ReleaseTRM 是否已填 F 欄版本**（有版本的機器才視為本次要上版）。 |
| R2.2 | 負責 **SIT 機器名稱 ↔ UAT 機器名稱**的對應。 |
| R2.3 | 顯示 **SIT 版本號**；依此版本號，開啟 **K 欄對應的 UAT Jenkins 網址**，把 SIT 版本號填入 Jenkins 將版本推到 UAT。 |
| R2.4 | 若 **J 欄有腳本**，須連帶填入上版內容。 |
| R2.5 | 可使用 **API Token** 自動完成上版。 |
| R2.6 | 上版期間**可能新增其他機器**，需能重新上傳，因此**每台機器是否上傳到 UAT 都必須手動按按鈕觸發**，不得整批自動送出。 |
| R2.7 | 觸發後顯示 **最新的 UAT 版本號**（G 欄）。 |
| R2.8 | **H 欄 = UAT 上一個版本**，作為**退版號碼**供備查；異常時人員可用此號碼退版。 |
| R2.9 | **B 欄打勾**：影響輸出時是否要帶出 §2.3 正式機器頁籤中 **D、E 欄的 Weblogic 欄位資訊**。 |
| R2.10 | **C 欄 = 機器別稱**，對應 §2.3 各正式環境表的 **F 欄別稱**；**別稱相同 = 正式環境需要同一個版本號**，可能有**多台正式機器對應同一個 UAT 版本機器**。 |

### 2.3 正式環境機器表（對應 `DCS`、`Farm XX`、`B2B` 等頁籤）

| ID | 需求 |
| --- | --- |
| R3.1 | 每個頁籤代表一個環境，記錄 **UAT 對應的正式環境機器名稱**，並對照記錄 **UAT 版本號與腳本名稱**。 |
| R3.2 | **表本身與表內機器都必須可維護**（可為 Excel 式編輯器）。 |
| R3.3 | 未來**可能新增新的 Farm 表**。 |
| R3.4 | 除 `DCS` 外，新增 Farm 表的命名規則：**開頭須為 `CN`、`VN` 或 `OTHER`**。 |

### 2.4 輸出結果畫面（對應 `Copy Page` 的 S1~X13）

| ID | 需求 |
| --- | --- |
| R4.1 | 最終要有一個**輸出結果畫面**；可參考 Copy Page 頁籤 `S1~X13`。 |
| R4.2 | **S 欄勾選**決定 `T1` 或 `U1` 是否帶出對應的整合內容。（依參考表：T1＝一般 TRM 內容；U1＝獨立 Weblogic TRM 內容，見 §5 U4） |
| R4.3 | `T2~T14`：列出**環境名稱**，告知使用者哪些環境內容會被輸出（即 §2.3 的環境清單）。 |
| R4.4 | `U` 欄：`T1`/`U1` **輸出內容的排序**。 |
| R4.5 | 輸出為 **Jira 編輯器（Wiki Markup）文字格式**，可參考 Jira WikiRenderer 說明頁（`https://jira.tc-gaming.co/jira/secure/WikiRendererHelpAction.jspa?section=all`）。 |
| R4.6 | 提供**預覽**，並可**調整輸出模板**。 |
| R4.7 | 使用者可**一鍵複製**後直接貼進 Jira。 |

### 2.5 檔案保存（全域）

| ID | 需求 |
| --- | --- |
| R5.1 | **每次都能保存當前輸入的資訊**。 |
| R5.2 | 可**另存新檔**。 |
| R5.3 | 可**開啟舊檔**並覆蓋保存。 |
| R5.4 | 可**自行選擇保存路徑**。 |
| R5.5 | （v0.2 新增，來源：使用者對程式形態問題的回覆）儲存的檔案除本機路徑外，也能**透過瀏覽器授權 Lark**，把檔案**存送到**使用者指定的 Lark 雲端資料夾：`https://igxy0zaeo1r.sg.larksuite.com/drive/folder/IfKxfUtOFlMuE5d3cJslNtpygXn?from=from_copylink`。 |

### 2.5-A 程式形態與資料放置（使用者已決定，v0.2）

| ID | 決策 |
| --- | --- |
| D1 | 程式形態＝**本機網頁**（以瀏覽器開啟）；非 Electron 桌面 App。 |
| D2 | 資料放置＝**全部放在同一個檔案**；每次上版另存一份完整檔（與現行 Google Sheet 複製一份的做法相同）。 |
| D3 | 現有 Google Sheet 的環境表、`SIT_UAT` 對應與 `TabSetting` 要提供**一次性匯入**作為初始資料。 |

### 2.6 使用者原話中的全域約束

- C0.1 設計上「可以是程式」，且是**可維護**的工具（見 G0）。
- C0.2 現行作業在 Google Sheet；新工具需涵蓋其用途，不依賴 Google Sheet 公式運作。

## 3. 參考表探索結果（證據，非使用者需求）

> 已把 Google Sheet 匯出為 xlsx 逐頁比對（2026-11-18）。以下是「現況怎麼運作」，用來校準需求，不會自動升格為需求。

**頁籤盤點**：`ReleaseTRM`、`Tool`、`DEV_SIT`（標示「不用了」）、`SIT_UAT`、`Copy Page`、各環境表（`CN/VN/OTHER` × `Farm1~7、B2B、FarmS1、FarmS2、FarmH1`、`DCS`、`DCS PCSO`、`Lotto PCSO`）、設定頁（`TabSetting`、`SpreadTabSetting`、`ReleaseTRM script計算`、`DCSserverMap`）、`加新Farm流程`。

**資料流（現況）**

1. `ReleaseTRM`：分區段（如 `B/F_DCS`、`B_CN/SEA`、`B_VN`、`F_CN/SEA/VN/PH`、`B/F_ICS/CBS/Mini`、`Jenkins02 IM`、`Else`），每區段有重複的表頭列；資料列 A=DEV job、B=DEV build、C=Script(`N/A` 或腳本)、D=SIT job、E=SIT build、F=SIT 最新號。約 78 列 job。
2. `SIT_UAT`：約 96 列 SIT↔UAT 對應。欄位：B=weblogic 勾選、C=別稱、D=SIT job、E=SIT 號、F=UAT job、G=UAT 號、H=退版號、I=由 ReleaseTRM 取 SIT 版號、J=由 ReleaseTRM 取腳本（找不到顯示 `Not found`）、K=UAT Jenkins job 網址、L=build console 網址（`K/G/console`）、M=給 Apps Script 的 JSON（`sitNubmer`、`uatName`、`uatUrl`）。
3. H 欄現行規則：若 SIT job 屬於 7 個 **DB Patch／特定 job**（regex 清單）→ 顯示 `X`（不退版）；否則 UAT 號 −1。
4. 各環境表：每列 = 一個「別稱(F) × 群組(C) × 正式機器」；欄位含 weblogic 名稱(D)、VN weblogic 名稱(E)、PROD 子系統名(L)、Comment(M)、Remark/上傳 job(N)、Upload Build(O)、排序(Y/Z)。群組(C)由 `TabSetting`（SIT job × 環境表的對應矩陣）決定。
5. `Copy Page`：先算出每個「環境表×群組」是否有要上的 job（job count>0），再依 `sort`（Front/TAC=10、IMS=20、CBS=30、其他=1）排序組合；每個環境輸出 `* Execute on <env> Jenkins（<Jenkins URL>）` ＋ 各群組的 Jira `{panel}` 表格；另有審批訊息模板（`@kh_kh_kh_001 please approve…`、`請開發檢查訊息模板`）與「佈署時間順序」（`FarmH1 > Farm1 > … > B2B`）。
6. Jira 輸出的表格結構：`||SubSystem||DEPLOYED||SIT BUILD #||UAT Rollback #||UAT BUILD #||Comment||Upload BUILD #||PROD BUILD #||Remark #||`；列格式 `| PROD名| Y| SIT號| 退版號| UAT號| Comment| Upload| | Remark|`；Weblogic 以 `Stop`/`Start` 列包夾（`|<weblogic> Stop|Y|X|X|X|<機器>|X| | |`）。

**安全發現**：`SIT_UAT` 內有 Jenkins 帳號與**明文密碼**，且有多個內部主機網址。新工具**不得**把 Token/密碼存進存檔或程式碼（見 §5 U3）。

## 4. 角色分工、順序與閘門（草案）

1. PM：本提示 → 使用者確認 → User Story / 條件式功能需求。
2. CEO：（確認後）產出市場、策略、平台風險、法規風險報告；PM 據此做風險與維護成本方案比較。
3. UI/UX：Top 5 風格選擇 → HTML 設計 → 使用者確認版本 → 標註交接。
4. Tech Lead／Frontend／Backend：依確認設計實作。
5. QA/Security：Jenkins 外部寫入、Token 保管、資料遺失（存檔）重點驗證；最終以實際使用者旅程驗收。
6. 外部寫入（觸發 UAT Jenkins）屬高風險：須在 `工作規範.md` 登錄**已確認**流程並取得使用者明確授權，才可真實執行；開發期間只做 dry-run／模擬伺服器。

## 5. 未決事項與衝突（需使用者回覆）

| ID | 問題 | 影響 | 預設假設（未確認前不採用為需求） |
| --- | --- | --- | --- |
| U1 | R1.3 原話「B2 開始貼上」，但參考表實際從 `A2` 起（A 欄為 DEV job）。 | 貼上區範圍 | 貼上區＝第 2 列起、A~F 欄，與參考表一致。 |
| U2 | ~~程式形態~~ **已決定（D1）：本機網頁。** | 全部架構 | — |
| U3 | UAT Jenkins 的 **參數名稱**（SIT 版號、腳本欄位叫什麼）、驗證方式（User+API Token）、是否需 CSRF crumb、是否要連 build 結果輪詢。 | R2.3–R2.5、R2.7 | 需使用者提供 1 個 UAT job 的 `buildWithParameters` 參數畫面截圖或名稱；Token 只存於系統憑證庫，不進存檔。 |
| U4 | `Copy Page` 的 T1/U1：是否＝「一般 TRM」與「獨立 Weblogic TRM」兩種輸出？模板需完整重現的範圍？ | R4.2、R4.6 | 依 §3-5/6 兩種輸出皆重現，模板可編輯。 |
| U5 | 退版號 H：取「觸發前 UAT 最新成功 build 號」還是沿用現行 `UAT 號 −1`？DB Patch（現行 regex 7 項）是否改成每列「不退版」勾選？ | R2.8 | 觸發前擷取實際 build 號；DB Patch 改為每列旗標。 |
| U6 | ~~主資料放哪~~ **已決定（D2）：全部放同一個檔案。** | R3.*、R5.* | — |
| U7 | ~~是否一次性匯入~~ **已決定（D3）：要。** | 導入成本 | — |
| U8 | Lark 保存（R5.5）：需要一個 **Lark 自建應用**（App ID／App Secret、`drive` 上傳權限、Redirect URL 白名單 `http://localhost:<埠>/callback`）。這個應用由誰申請？公司資安是否允許把上版資料（機器名、版號、內部網址）存放在 Lark Suite？存到資料夾時，同名檔案要「新增一份」還是「覆蓋」？ | R5.5 | 先做可關閉的功能開關；未取得應用憑證前，R5.5 以模擬伺服器開發，不阻擋本機存檔。App Secret 不進程式碼與存檔。 |

## 6. 提案（PM 建議；非使用者需求，待確認）

- 本機網頁 ＝「本機小型服務（Node）＋瀏覽器畫面（TypeScript）」。原因：瀏覽器直接呼叫內網 Jenkins 會被 CORS 擋下；Lark OAuth 的 App Secret 不能放瀏覽器；本機服務可代為呼叫並保管 Token。選路徑另存／開檔用瀏覽器的檔案存取功能（僅 Chrome／Edge 支援），其他瀏覽器退而下載檔案。
- 存檔格式：版本化 JSON（`.gedrel`），含 schema 版本與遷移；寫入採「先備份再覆蓋」避免毀檔。
- Excel 式表格：使用具備貼上、多選、鍵盤導覽的成熟元件（需在規劃階段做授權與維護成本比較，避免商用授權風險）。
- 輸出引擎：以模板（可編輯）＋純函式產生 Jira Wiki，附黃金樣本測試，與現行 Sheet 輸出逐字比對。

## 7. 覆蓋對照表（原話 → 需求 ID）

| 原話項目 | 需求 ID |
| --- | --- |
| 「維護的上版本工具」「可以是程式」 | G0、C0.1、C0.2 |
| 1. A1 貼 TRM 單號 | R1.2 |
| 1. 貼上 Jira 格式、Excel 方式貼上 | R1.1、R1.3 |
| 1. A=Dev 機器名、B=版本、C=Script/N/A、D=SIT 名、E=版本 | R1.4~R1.8 |
| 1. F=E 最後一組號碼（空白分隔） | R1.9 |
| 1. 頁面可維護 | R1.10 |
| 2. 取決於 ReleaseTRM F 欄 | R2.1 |
| 2. SIT↔UAT 對應、顯示 SIT 版號 | R2.2、R2.3 |
| 2. 開 K 網址填 SIT 版號推 UAT、J 腳本帶入 | R2.3、R2.4 |
| 2. API Token | R2.5 |
| 2. 每台手動按鈕、新增機器需重傳 | R2.6 |
| 2. 顯示最新 UAT 版號 | R2.7 |
| 2. H 欄上一版本供退版 | R2.8 |
| 2. B 欄勾選影響 Weblogic 輸出 | R2.9 |
| 2. C 別稱＝各表 F 別稱、同別稱同版號、多對一 | R2.10 |
| 3. 各環境 UAT→正式機器表、版號與腳本對照 | R3.1 |
| 3. 表與機器可維護、Excel 編輯器 | R3.2 |
| 3. 未來新增 Farm 表；CN/VN/OTHER 開頭 | R3.3、R3.4 |
| 4. 輸出畫面、S1~X13 | R4.1 |
| 4. S 勾選決定 T1/U1 | R4.2 |
| 4. T2~T14 環境名稱 | R4.3 |
| 4. U 排序 | R4.4 |
| 4. Jira 格式、WikiRenderer、預覽與調整模板、直接複製貼上 | R4.5~R4.7 |
| 5. 保存、另存、開舊檔覆蓋、選路徑 | R5.1~R5.4 |
| 回覆：本機網頁；可存本機路徑，也可透過瀏覽器授權 Lark 存送到指定資料夾 | D1、R5.5 |
| 回覆：資料全放同一個檔案 | D2 |
| 回覆：要一次性匯入 | D3 |
| 回覆：v0.1 內容確認無誤 | §8 |

## 8. 確認紀錄

| 版本 | 狀態 | 使用者確認 | 日期 |
| --- | --- | --- | --- |
| v0.1 | confirmed | 使用者於 AskQuestion「confirm」選擇「確認無誤，可以往下拆 User Story 與設計」 | 2026-11-18 |
| v0.2 | partially-confirmed | D1~D3、R5.5 為使用者本人回覆內容；U3、U8 待回覆後才能定稿 Jenkins 與 Lark 功能細節 | 2026-11-18 |
