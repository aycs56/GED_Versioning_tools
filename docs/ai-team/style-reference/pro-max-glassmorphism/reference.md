# 風格參考紀錄：Glassmorphism（`pro-max-glassmorphism`）

- 選定日期：2026-12-01
- 類型／來源：visual／`ui-ux-pro-max`（來源鍵 `glassmorphism`，styles.csv 第 3 列）
- 索引核對日：2026-11-25

## 專案內副本（交接時以這些路徑為準）

| 內容 | 專案內路徑 | 原始位置（技能根目錄 = `~/.cursor/skills`） |
| --- | --- | --- |
| 來源摘錄 excerpt | `docs/ai-team/style-reference/pro-max-glassmorphism/source-excerpt.md` | `ui-ux-pro-max/data/styles.csv` |
| 預覽縮圖 preview | `docs/ai-team/style-reference/pro-max-glassmorphism/pro-max-glassmorphism.jpg` | `ui-ux-designer/assets/style-gallery/previews/pro-max-glassmorphism.jpg` |
| 元件範本定義（tokens/css） component-spec | `docs/ai-team/style-reference/pro-max-glassmorphism/component-spec.json` | `ui-ux-designer/assets/style-gallery/specs/(specs/*.json)` |
| 可操作 HTML 元件範本（瀏覽器直接開啟，離線可用） | `docs/ai-team/style-reference/_gallery/demo.html?style=pro-max-glassmorphism` | `ui-ux-designer/assets/style-gallery/demo.html?style=pro-max-glassmorphism` |

## 其他定位資訊

- `_gallery/` 是所有風格共用的範本執行檔（demo.html／css／js／catalog-data.js／images）；其中「返回風格圖鑑」連結只在技能目錄內有效。
- 本機技能根目錄（本次匯出時）：`C:\Users\User\.cursor\skills`
- 重新解析：`python <skill-dir>/scripts/style_ref.py resolve pro-max-glassmorphism`

## 官方示例（使用者指定）

| 項目 | 內容 |
| --- | --- |
| 名稱 | DataPulse（uupm-1 SaaS analytics dashboard） |
| URL | https://uupm.cc/demo/saas-analytics-dashboard |
| 本機縮圖 | `docs/ai-team/design/assets/ref-datapulse-saas-analytics.png` |
| 轉譯 | 極光底、磨砂卡、白亮邊、KPI 數字卡；表格工作區改用不透明內芯，不套用其行銷留白 |

## 使用提醒

- 這是參考資料，不覆蓋專案需求、品牌與已確認設計。
- 風格注意事項：Low-contrast backgrounds, critical accessibility, performance-limited, dark text on dark。本專案已把實心主色加深至 `#0058C7`，並提供降低透明度後備。
