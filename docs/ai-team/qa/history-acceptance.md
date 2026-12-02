# US-09／D39 檔案流程驗收

日期：2026-12-02。平台：Windows、Node 24、Chromium，1440×900／1280×800、CSS pixel。範圍：Header、S08 開啟／儲存／同名覆蓋及失敗恢復；不含 Jenkins 推送、xlsx、模板功能的完整重驗。

設計基線為 v1.6 使用者確認及 v1.7 使用者指定的單一關鍵字下拉選單；PM、UI/UX 與工程沿用同一 canonical HTML。產品未帶入 historyDemo、模擬讀寫及新增設計審閱控制。

## 執行結果

| 驗證 | 結果／證據 |
| --- | --- |
| `npm.cmd test` | 20 個測試檔、73 項通過；包括 18 項固定目錄／名稱／連結邊界及 3 項寫入／備份／競態保護 |
| `npm.cmd run typecheck` | 通過 |
| `tests/browser/history-journey.js` | 真實 API／磁碟與瀏覽器旅程 45 項通過；後續將點擊展開斷言加入此腳本，下列定向回驗覆蓋其最後修正 |
| `tests/browser/history-recovery.js` | 16 項通過；真實格式不完整文件、存檔重試，以及 HTTP 500／延遲回應的故障注入 |
| 關鍵字選單定向回驗 | 最後修正後 5 項通過：點欄位展開、展開時取消、箭頭展開、鍵盤選定、選定後取消 |
| 設計互動 | v1.7 單一關鍵字選單 6 項通過；儲存同寬條件沿用 v1.6 確認 |
| 磁碟備份 | 確認覆蓋後 AppData `.bak` 保留 BEFORE-0 原內容；無殘留 `.tmp` |

實際原專案服務（4187）曾完成 45＋16 項。收尾重跑時，一個反覆建立的固定測試路徑 `TRM-43491.gedrel` 被 Windows 拒絕 rename（EPERM）；同一服務的全新檔案及其確認覆蓋均成功。未改用刪除舊檔或非原子覆寫來規避。後續以相同來源雜湊的隔離專案副本（4188）重跑，45＋16 項通過。最後選單修正另以 5 項回驗通過。檔案拒絕的外部持有者未確認，不能宣稱修復 OS 鎖定；產品會顯示失敗並保留目前資料，這是已驗證的錯誤路徑。

所有驗收服務使用獨立 APPDATA、`GED_JENKINS_LIVE=0` 及去識別化主機種子 `jenkins.example.invalid`。未操作真實 Jenkins、帳號或 Token。500 與延遲測試只驗證 UI 恢復，不宣稱曾修改作業系統 ACL；正常儲存、重開、確認覆蓋、過期清單競態與備份都使用真實 API。

## 功能與畫面覆核

| 需求 | 觀察結果 | 渲染證據 |
| --- | --- | --- |
| 移除另存／統一儲存 | Header 只留開啟與儲存，Popup 名稱為儲存 | [儲存](screenshots/history-save-suggestions.png) |
| 固定目錄／副檔名外置 | API 僅接受名稱，固定 `<project>/version history`；輸入只帶入 stem，`.gedrel` 在右側 | 同上 |
| 快速選單同寬 | 1440px 下 input/list 均 470.578125px，左緣均 449px；1280px 同寬檢查也通過 | [1280px](screenshots/history-save-1280.png) |
| 即時同名／確認覆蓋 | 大小寫同名即時提示；返回保留名稱；取消不改檔，確認才備份及寫入 | [覆蓋確認](screenshots/history-overwrite.png) |
| 關鍵字下拉開啟 | 無獨立搜尋框；輸入篩選、滑鼠／鍵盤選取，選取本身不開啟；修改文字清除舊選取 | [關鍵字選單](screenshots/history-open-keyword.png) |
| 未存檔保護 | 先確認取代，返回或取消保留原內容 | [取代確認](screenshots/history-discard.png) |
| 空／載入／錯誤／無結果 | 停用開啟；關鍵字可修改、清單可重新整理；儲存清單失敗可關閉重開 | [空](screenshots/history-open-empty.png)、[載入](screenshots/history-list-loading.png)、[錯誤](screenshots/history-list-error.png)、[無結果](screenshots/history-open-no-results.png) |
| 儲存／套用失敗 | 保留檔名、內容、設定與 dirty 狀態；寫入中停用控制，避免重複請求 | [寫入失敗](screenshots/history-save-error.png)、[開啟失敗](screenshots/history-open-invalid.png) |

Designer 使用 impeccable 在實際渲染上核對層級、位置、控制項幾何、SVG、焦點、文字及恢復路徑；沿用 Glassmorphism。modal 600px、輸入 44px、列表 max-height 156px，儲存列表與 input 精確同寬。長的隔離目錄換行屬已規定的 overflow-wrap。文字／按鈕／邊界色票沿用交接紀錄的對比檢查；停用按鈕不受主鈕 hover 覆寫。最終必要修正回驗通過，沒有新增美化提案。

## 缺陷與修正紀錄

- H01：開啟 API 可解析、但 renderer 無法套用的空環境文件，會先改動部分資料。先保存完整 snapshot；套用失敗恢復 snapshot 與環境索引，並保留 dirty。真實不完整檔案回驗確認所有 snapshot 欄位相同。成功開啟時重設環境索引，避免新檔較少環境表時越界。
- H02：in-flow 清單在 blur 收合會使取消按鈕於 pointer-down／click 間位移；focus 提早展開也可能改變點擊落點。保留確認的版面，只在 click／輸入／方向鍵展開，改在 body click 收合。最終 5 項定向回驗涵蓋點擊、取消、箭頭與鍵盤。
- H03：原專案某一反覆使用測試路徑的 Windows EPERM，屬未確認外部原因。PM 保留原子寫入及全部驗收條件，採相同來源隔離副本驗證；沒有產品補丁或弱化覆蓋條件。UI 錯誤保留行為、全新實際寫入與覆蓋都已驗證。停止針對受拒路徑的重複覆寫。
- Harness：初次 CLI API request 缺 absolute base URL；另曾在 startup 尚未完成時比對 snapshot，以及延遲 route 尚未結束時 unroute。已固定 origin、等待服務 ready 與等待回應後移除攔截；不計為產品修復成功。

## 重跑方式與界線

在新的專案測試副本啟動相同 `app/`、`src/`、`package.json`，使用獨立 APPDATA 並預先放去識別化 seed，設定 `GED_NO_BROWSER=1`、`GED_JENKINS_LIVE=0`、未占用 PORT。fixture 名稱若已存在，腳本會停止，避免覆蓋其他檔案。

```text
npx.cmd --yes --package @playwright/cli playwright-cli -s=history-qa open http://127.0.0.1:<PORT>/ --headed
npx.cmd --yes --package @playwright/cli playwright-cli -s=history-qa run-code --filename tests/browser/history-journey.js --raw
npx.cmd --yes --package @playwright/cli playwright-cli -s=history-qa run-code --filename tests/browser/history-recovery.js --raw
```

測試會建立指定的 `.gedrel` 與隔離 AppData 備份。結束先停自己的服務、確認路徑與測試檔內容，再清理自己的副本。原專案既有未提交工作、正式檔案與 AppData 不在清理範圍。

此批設計產物只保留 v1.5／v1.6／v1.7，退休 44 張 v1.2～v1.4 截圖可從本地提交 `1e5ba38` 還原。既有更早設計圖的依賴盤點不在本次範圍，未刪除。最新清單由 `docs/ai-team/artifacts.json` 管理。

收尾：產品差異已提交本地 `main` 的 `ade8cdf`；前一階段為 `1e5ba38`，未推送遠端。只提交本次差異，原工作區其他變更仍留在工作區。測試服務 4187／4188、設計伺服器與本次瀏覽器已關閉；確認邊界後移除三個具名暫存區 history-fixture-project、history-runtime、history-task-baseline。原專案測試檔已清除，version history 保留空資料夾；EPERM 測試檔於服務停止後亦可清除。保留計畫複驗 remove_files／over_limit 均為空。
