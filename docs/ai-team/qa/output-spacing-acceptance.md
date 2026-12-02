# 輸出空白行與 Popup 驗收

日期：2026-12-02。基線：`29a9c9f`，主工作區起始乾淨；範圍為使用者本輪三項要求。

## 修正與原因

- 獨立 Weblogic 的 DB 結尾、群組結尾及複製全部的 Farm 串接仍加入空白行。改在 W 模式使用相鄰行，保留必要的標題／表格／panel 換行；V 模式間隔不變。Domain、產品與 canonical 同步。
- 分環境複製使用小型按鈕，關閉使用一般尺寸；統一為既有 Popup 大型動作 128×44 px，含無環境的空狀態。
- 腳本輸入框原本使用白色半透明 `--stroke`，在白色列表上看不出邊界。改為 #718096 邊框、#f8fbff 淡底、36 px 高；hover 加深、focus 保留藍色外框。僅限 S12 腳本欄位。

## 驗證

- 先新增混合 DB／不同 Weblogic／一般 Job／多 Farm 的 domain 回歸案例：舊版出現空行而失敗，修正後通過。
- `npm.cmd test`：25 個測試檔、167 項通過；`npm.cmd run typecheck` 通過。
- `output-weblogic-journey.cjs` 與 `output-cross-group-journey.cjs` 在產品／canonical 通過：兩種模式的全部及分環境複製、同名跨群組合併、不同名稱／Farm 分開、編輯後重新分組及匯入說明。重跑時不覆寫歷史截圖。
- Edge 158.0.4370.45，隔離瀏覽器在 1440×900、1920×1080 各驗產品與 canonical。所有複製／關閉按鈕實測 128×44 px；空狀態可關閉，無水平溢出。混合輸出不含分隔空行，複製內容等於預覽，全部＝各環境以單一換行串接。[尺寸及複製結果](output-spacing-results.json)。
- 追加腳本欄位後另做相同兩種視窗的實際驗證：未聚焦深色邊框與淡底、hover、藍色焦點框、Tab 移至還原、長腳本與 10 個環境、編輯提示、還原、確定保存、取消不保存、勾選隱藏／顯示均通過。[欄位結果](script-input-results.json)。這是局部樣式調整，未另新增鏡像 CSS 的自動化測試。
- 實際檢視產品／設計的輸出與 Popup 渲染，範圍內無待修差異。Canonical SHA-256：`81346D5A6BEBBD9748746949FB68DD402CB0F0573DCD2EA7C952B537A6AD4B53`。

## 畫面

| 情境 | 產品 | Canonical |
| --- | --- | --- |
| 獨立 Weblogic 預覽 | [產品](screenshots/output-tight-product.png) | [設計](screenshots/output-tight-design.png) |
| 分環境複製 1440 | [產品](screenshots/copy-each-product-1440.png) | [設計](screenshots/copy-each-design-1440.png) |
| 分環境複製 1920 | [產品](screenshots/copy-each-product-1920.png) | [設計](screenshots/copy-each-design-1920.png) |
| 腳本未聚焦 1440 | [產品](screenshots/script-input-product-1440.png) | [設計](screenshots/script-input-design-1440.png) |
| 腳本未聚焦 1920 | [產品](screenshots/script-input-product-1920.png) | [設計](screenshots/script-input-design-1920.png) |
| 腳本取得焦點 1440 | [產品](screenshots/script-input-focused-product.png) | [設計](screenshots/script-input-focused-design.png) |

## 邊界

瀏覽器以記憶體 API／剪貼簿 spy 驗證，外部請求為 0；未連線 Jira 編輯器或真實 Jenkins，未讀個人憑證或上版檔。保留使用者模板／內容本身的換行，不以全字串正規化刪除內容。此輪不需重啟後端，重新整理頁面即可載入前端修正；未推送遠端。
