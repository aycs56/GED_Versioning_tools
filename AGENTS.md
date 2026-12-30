# 專案提交與推送

開始工作前先讀取「工作規範.md」。使用者明確要求推送 GitHub 時，沿用現有私人儲存庫 origin/main。每次推送均須包含最新的本機模板與工作檔。

1. 執行 `npm run sync:saves` 讀取本機模板庫並檢查工作檔。失敗先排除原因，避免推送舊快照。
2. 核對 `templates/library.json` 與 `version history/` 第一層所有 .gedrel 的新增、修改及刪除。檢查內容並將這兩項範圍內的變更與本次專案變更一併提交。排除參考文件、憑證、設定與備份。
3. 推送前再執行一次同步，確認上述範圍與 HEAD 一致，包含未追蹤檔。核對 origin 與遠端進度後使用一般快轉推送，驗證遠端 main 的提交編號。

# AI 團隊 Skill 維護

每次新增或更新 AI 團隊 Skill，先讀已安裝的 `project-work-governance/references/skill-portability.md`，同次完成 Codex、Claude Code、Antigravity 的必要轉換與受影響驗收，更新專案的相容性主表及功能主檔。分別記錄發現、讀取、實際套用與腳本／插件／外部 runtime 能力；未驗證或受阻不可標為已支援。保留來源、相對依賴、授權與版本雜湊，從正式來源隔離安裝驗證後再同步全域。真實模型呼叫遵守既有核准範圍與累計預算，不自動擴額、替換模型或解除權限限制。
