# GED 上版工具

本機網頁，用來取代 Google Sheet 上版作業。請用 **Chrome 或 Edge**，並只在這台電腦開。

## 怎麼啟動

1. 安裝 [Node.js](https://nodejs.org/) 20 或以上。
2. 雙擊 `啟動.bat`。第一次會安裝套件，然後開啟 `http://127.0.0.1:4173/`。
3. 也可以在專案目錄執行：

```text
npm install
npm start
```

服務只聽 `127.0.0.1`。從別的機器連進來會被拒絕。

## 這版做得到

- 貼上並編輯 QA ReleaseTRM、SIT_UAT、環境表；輸出頁預覽與複製 Jira Wiki。
- 存成 `.gedrel`。覆蓋時會把舊檔備份到 `%APPDATA%\GED_Versioning_tools\bak`（預設留 3 份）。
- Jenkins 帳號與 Token 存在 `%APPDATA%\GED_Versioning_tools\jenkins.cred.json`，**不會**寫進上版檔或專案目錄。
- 推送 UAT **目前只模擬**成功或 401。真實觸發還沒開放。

畫面風格對照已確認的設計稿 v1.1（Glassmorphism／DataPulse）。

## 這版還沒做、也不要當成已完成

- 真實 Jenkins 觸發（還要確認驗證方式，並在 `工作規範.md` 登錄後才能開）
- 存到 Lark
- 從本機 xlsx 重匯 Google Sheet（畫面上已有去識別化內建種子）
- 用黃金樣本逐字比對輸出（真實樣本在本機 `參考文件/`，不進 Git）

## 測試

```text
npm test
npm run typecheck
```

不要把 `參考文件/`、憑證檔或任何含帳密的內容提交到 Git。
