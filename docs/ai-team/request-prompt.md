# 需求整合提示（Request Prompt）— GED 上版工具

- 版本：v0.3
- 狀態：v0.1 範圍已由使用者確認（見 §8）。v0.2 新增 R5.5 與 D1~D3；v0.3 併入使用者對 U1、U3、U5、U8、U9 的回覆（D4~D9）與兩份真實樣本的發現（§3.1）。仍待回覆的項目見 §5（U3b、U4、U8、U10~U12）。實作前仍須通過 UI/UX 設計確認與外部寫入授權閘門。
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

### 2.5-B 使用者於 2026-11-18 16:24 的回覆（v0.3，視為使用者需求）

| ID | 決策 |
| --- | --- |
| D4 | UAT Jenkins 觸發參數名稱：`BUILD_NUMBER`（填 SIT 版號）、`LIST_FILE`（填寫腳本）。 |
| D5 | 退版號規則：用「**觸發前實際最新建置號**」（取代現行 `UAT 號 −1`）。 |
| D6 | 別稱重複的處理：**依 ReleaseTRM 有填寫、且 SIT job 名稱相同的 `SIT Latest #` 才會上版**；即每一列是否上版，只看它的 SIT job 名稱在 ReleaseTRM 有沒有對應且有值的 SIT Latest #。 |
| D7 | Lark：使用者**已建立好資料夾**（即 R5.5 的網址）；以**網頁開啟授權後上傳**即可。 |
| D8 | ReleaseTRM 貼上區確認為 **`A2`** 起（原話「B2」為口誤）。 |
| D9 | 使用者另提供兩份**有資料的真實樣本**（Google Sheet）：`TRM-42634`、`TRM-43491`，作為輸出的黃金樣本來源。 |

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

### 3.1 真實樣本發現（`TRM-42634`、`TRM-43491`；證據，非使用者需求）

> 樣本已存於 `參考文件/sample_*.xlsx`，並抽出輸入與現行輸出到 `參考文件/golden/<TRM>/`（兩者皆被 `.gitignore` 排除，因含內部主機網址；要入庫的測試資料須先去識別化）。

1. **版號資料型態**：`DEV BUILD #`／`SIT BUILD #` 可為單一數字（`192`）或多組（`74 76`、`366 368 369`）；`SIT Latest #` 取最後一組（`76`、`104`）。`Script List` 可為 `N/A`，或**以逗號相連的多個腳本**（`TCG_LOTT_LGS-v2.60.0.lst,…v2.60.3.lst`），也可為單一檔名（`20261109.lst`）。
2. **`SIT_UAT` 的 A／E／G 欄是寫入值，不是公式**：A＝上版日期戳（如 `20261014`；表頭 A2 是有日期的列數）、E＝SIT No.、G＝UAT No.；只有 H（退版號，現行為 `G−1`）、I（取 ReleaseTRM 版號）、J（取腳本）、K、L、M 為公式。DB Patch 類顯示 `X`（不退版）。→ 新工具以「上版日期」欄保留此資訊。
3. **輸出環境＝Farm 名稱，不是頁籤**：`T` 欄環境（`Farm1`、`B2B`、`Farm2`…`Farm7`、`FarmS1`、`FarmS2`、`FarmH1`、`DCS`、`DCS PCSO`、`Lotto PCSO`，共 14 項）會把 `CN <Farm>`、`VN <Farm>`、`OTHER <Farm>` 三個頁籤中同一 Farm 的群組合併成一個環境輸出。群組名稱例：`LottoCN.B2B`、`Mini-gameCN.B2B`、`LottoVN.B2B`、`Front.B2B`、`FrontCN.B2B`、`FrontSEA.B2B`、`CBS.Farm1`。環境內群組先依群組排序（Front/TAC=10、IMS=20、CBS=30、其餘=1），同值再依「頁籤-群組」名稱字母序。
4. **每個環境各有 Jenkins 網址**（`X` 欄），部分仍是未填的佔位文字（如 `s1 jenkins ap url`、`PCSO url`）。DB 類列的 `Remark` 放的是 DB Jenkins 網址。
5. **Weblogic 行為**：一般輸出（V）在群組面板內以 `|<標籤> Weblogic Stop|Y|X|X|X|<機器清單>|X| | |` 開頭、`…Start…` 結尾（有 VN Weblogic 者另有一組，Start 順序與 Stop 相反）；獨立輸出（W）則依每個 Weblogic 機器名稱各產生一個 `{panel}`（含 Stop、對應的部署列、Start），沒有 Weblogic 的列另外集中輸出。Weblogic 標籤在兩種輸出的來源不同（一般輸出由 Copy Page 的 M／O 欄規則決定，如 `TCG7 LGS`；獨立輸出取環境頁籤標題格，如 `H1 LGS Weblogic`）。DB 類列另有 `* Deployment <群組> DB Start` 面板，腳本顯示在 `Comment` 欄。
6. **資料列欄位對應**：`| <PROD 名稱>| Y| <SIT 版號>| <退版號>| <UAT 版號>| <Comment>| <Upload Build>| | <Remark>|`，與 §3-6 一致。
7. **審批訊息**：以已勾選環境的排序數字由小到大排出「佈署順序」（例：`FarmH1 > FarmS2 > Farm7 > … > B2B`），未勾選的環境不出現；另有「請開發檢查」訊息模板。
8. **現行瑕疵**：`U1` 以單一空白連接各環境，導致第二個環境起以 ` * Execute…`（前置空格）開頭；`T1`/`U1` 在大量環境時超過儲存格上限而顯示 `#VALUE!`；空白行數量不一致。環境表資料列是以**列號**綁定 `SIT_UAT`（公式 `=SIT_UAT!C4`），新增或排序列容易錯位。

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
| U1 | ~~貼上區~~ **已決定（D8）：`A2` 起、A~F 欄。** | — | — |
| U2 | ~~程式形態~~ **已決定（D1）：本機網頁。** | 全部架構 | — |
| U3 | ~~參數名稱~~ **已回覆（D4）**：`BUILD_NUMBER`、`LIST_FILE`。 | — | — |
| U3b | 仍缺：①驗證方式（帳號＋API Token？）與是否需 CSRF crumb；②`LIST_FILE` 的值格式：樣本中一列腳本是以**逗號相連**的多個 `.lst`（例如 `a.lst,b.lst`），是否原樣傳入？③ReleaseTRM 的 C 欄為 `N/A` 時，`LIST_FILE` 傳空字串，還是不傳此參數？ | R2.4、R2.5 | ①帳號＋API Token，先以模擬伺服器驗證 crumb 流程；②原樣傳入；③傳空字串。真實觸發前須實測確認。 |
| U4 | ~~T1/U1 是否＝一般與獨立 Weblogic~~ **已由樣本證實**：`T1`＝各環境「一般 TRM（V 欄）」以空白行相連；`U1`＝各環境「獨立 Weblogic TRM（W 欄）」相連（見 §3.1）。 | R4.2 | — |
| U5 | ~~退版號~~ **已決定（D5）**。補充：「最新建置號」取 Jenkins `lastBuild` 的 `number`；若其結果不是 SUCCESS，在畫面警示（不阻擋）。DB Patch 現行為不退版（顯示 `X`），改成每列「不退版」旗標。 | R2.8 | 若 D5 想改取「最後一次成功建置」，請告知。 |
| U6 | ~~主資料放哪~~ **已決定（D2）：全部放同一個檔案。** | R3.*、R5.* | — |
| U7 | ~~是否一次性匯入~~ **已決定（D3）：要。** | 導入成本 | — |
| U8 | Lark 保存（R5.5）：資料夾已建立（D7），但**網頁授權仍必須有一個 Lark 自建應用**（取得 App ID／App Secret，開啟「上傳檔案到我的空間」相關權限，並把 `http://127.0.0.1:<埠>/callback` 加到應用的 Redirect URL 白名單）；沒有應用就沒有授權頁可用。①這個應用由誰建立？（租戶管理員是否需審核？）②公司資安是否允許把上版資料存放在 Lark Suite？③資料夾已有同名檔案時「新增一份」還是「覆蓋」？ | R5.5 | 先做可關閉的功能開關；取得應用憑證前以模擬伺服器開發，不阻擋本機存檔。App Secret 不進程式碼與存檔。同名預設「新增一份」。 |
| U9 | ~~別稱重複~~ **已決定（D6）**。實作含意：各 `SIT_UAT` 列各自依「SIT job 名稱＋ReleaseTRM 的 SIT Latest #」判斷是否上版，不再以別稱判斷衝突；環境機器列需指向確切的 `SIT_UAT` 列（匯入時由現有表的公式參照 `=SIT_UAT!C<列>` 還原，不靠別稱猜測）。 | R2.1、R2.10 | — |
| U10 | 輸出比對基準：現行 Sheet 輸出中有「額外空白行數量不一」、`U1` 用單一空白相連導致第二個環境以「空格＋`*`」開頭（Jira 會當成一般段落而非項目符號）等瑕疵。黃金樣本比對是否接受「**移除重複空白行、統一換行、並修正環境之間以空白行分隔**」的正規化後逐項一致？ | R4.1、R4.7 | 接受正規化；其餘文字（含空格、欄位順序）逐字一致。 |
| U11 | 樣本 `TRM-42634`：`LGS Patch DB`（`TCG SIT - 01 LGS Patch DB`）在 ReleaseTRM 有 SIT Latest # `192` 與腳本，但 `SIT_UAT` 該列沒有「上版日期」（A 欄）、SIT No. 與 UAT No.，輸出也沒有帶出。這是刻意不上，還是漏上？新工具是否需要每列「本次不上版」勾選？ | R2.1 | 依 D6，有版號即預設上版；每列提供「本次不上版」勾選（預設未勾），並顯示警示「有版號但未推 UAT」。 |
| U12 | 輸出長度：兩份樣本中，9 個環境的一般輸出約 27,000 字元，獨立 Weblogic 輸出約 50,000 字元以上；`TRM-42634` 的 `T1`/`U1` 在 Google Sheet 因超過儲存格上限顯示 `#VALUE!`。Jira 欄位也可能有字元上限（Jira Server 預設為 32,767，需向 Jira 管理者確認）。 | R4.7 | 工具顯示總字元數、超過門檻時提示，並提供「依環境分別複製」。上限數值待確認。 |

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
| 回覆 16:24-1：參數 `BUILD_NUMBER`、`LIST_FILE` | D4 |
| 回覆 16:24-2：兩份真實樣本 | D9、§3.1 |
| 回覆 16:24-3：退版號用觸發前實際最新建置號 | D5 |
| 回覆 16:24-4：依 ReleaseTRM 同名 SIT job 的 SIT Latest # 才上版 | D6 |
| 回覆 16:24-5：資料夾已建立，網頁授權後上傳 | D7、U8 |
| 回覆 16:24-6：A2 | D8 |

## 8. 確認紀錄

| 版本 | 狀態 | 使用者確認 | 日期 |
| --- | --- | --- | --- |
| v0.1 | confirmed | 使用者於 AskQuestion「confirm」選擇「確認無誤，可以往下拆 User Story 與設計」 | 2026-11-18 |
| v0.2 | partially-confirmed | D1~D3、R5.5 為使用者本人回覆內容；U3、U8 待回覆後才能定稿 Jenkins 與 Lark 功能細節 | 2026-11-18 |
| v0.3 | partially-confirmed | D4~D9 為使用者本人回覆（2026-11-18 16:24）；U3b、U8、U10、U11、U12 待回覆；§3.1 為證據不是需求 | 2026-11-18 |
