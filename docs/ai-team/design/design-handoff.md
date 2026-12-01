# 設計交接（產品實作用）

| 項目 | 內容 |
| --- | --- |
| 需求／計畫 | `request-prompt.md` v0.3、`functional-requirements.md` v0.2、`user-stories.md` |
| HTML | `docs/ai-team/design/release-tool-design.html` v1.1，雜湊 `DA4F833B8E0AC572` |
| 確認 | 使用者 2026-12-01「這個版本可以」；範圍＝全部畫面 S01～S12 |
| 目標框架 | 本機 Node 服務＋瀏覽器 TypeScript／vanilla HTML；視覺對照確認稿，不另建主題 |
| 渲染證據 | `screenshots/v11-*.png`，1440×900，Edge |
| PM 覆蓋 | `README.md` §3，v1.1 passed |
| 產品路徑 | `app/index.html`（確認稿）、`app/assets/ged-mark.svg` |
| 表格元件 | vanilla `table.grid`＋contenteditable＋純文字貼上（T1 決議；排除 Handsontable） |
| 字體 | Segoe UI／PingFang TC／Microsoft JhengHei 14px／1.5；等寬 Cascadia Mono |
| 色票 | 見 `../ui-ux-spec.md`；實心主鈕 `#0058C7`、CTA `#15803D`、列高 32px、表頭 36px |
| 圖示 | SVG sprite（`#i-folder` 等）＋ GED 標誌 SVG |
| 文案 | 確認稿既有繁中；`speak-human-tw` 已於設計階段檢查 |
| 動效 | 0.12–0.18s；`prefers-reduced-motion`／`prefers-reduced-transparency` 後備 |
| 保真 | 殼層磨砂＋極光、表格不透明、焦點 3px `#0058C7`；允許 OS 字型微差，不允許列高／主色／防誤觸鈕面積偏離 |

畫面錨點、需求對照與狀態清單以確認稿 `data-screen`／`data-requirement` 與 `README.md` PM 表為準。
