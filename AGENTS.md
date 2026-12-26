# qr-studio 專案規則

此為獨立的 GitHub Pages 靜態 Web App。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文（台灣）溝通。

- 每次施工先依共用開工流程檢查規範更新，再依序讀本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先讀完第一、二層，絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 與 Git 工作區。
- 預設嚴格隔離不讀其他 App 專案；使用者說「`收尾`」時依共用庫標準收尾 SOP 執行。
- App 交付內容修改後先核對 `origin/main`（首次未建倉前無遠端），第一次預覽前執行 `node tools/prepare-preview.mjs` 編版號並建置 `offline.html`，再跑 `node --test tools/verify.mjs` 與無頭瀏覽器驗證。
- **新 App 首發 GH 單線解耦**：本專案首發完成本機 `git commit`、登記 Local `catalog.mjs` 與釋放鎖後，統一交由常駐窗口「GH 發布員」單線建倉、推送、啟用 Pages 與投遞 `directory-queue`；個別開發對話不得自行執行 `gh repo create`。

## 本專案特有規格與分類

- **分類**：**(C) 可泛化全球工具**（ISO/IEC 18004 靜態 QR Code，不標記 `data-region`）。
- **產品定位**：對標 QR Code Monkey / Beaconstac / Bitly，主打 **100% 永久靜態高容錯 QR Code**（網址／WiFi／vCard／Email）、客製色彩／漸層／造型／Logo、即時 WCAG 對比度檢查、純向量 SVG 與高解析 PNG（512–4096px）匯出、本機範本儲存與一鍵 JSON 備份。
- **發表狀態**：`v001 · Beta`（`version.js` 維持嚴格格式 `const RELEASE = 'v001';`，`app.js` 以 `IS_BETA = true` 在頁首與歷史版本區低調顯示 `v001 · Beta`）。
- **語系政策（Beta 期）**：`en` 與 `zh-TW` 具完整操作介面與說明文案；其餘 16 語系保留範本通用 18 語系文案與各自 `appName`，進階控制項暫以英文 fallback，轉正式版（移除 `Beta`）前須補齊全 18 語系並通過 5 角色黑盒假人驗貨（Persona QA）。`tools/directory-names.json` 已填妥全部 18 語系當地名稱。
- **隱私紅線**：QR 內容、WiFi 密碼、上傳 Logo 與本機範本全程只在瀏覽器本機處理，零上傳、零追蹤、零廣告；WiFi 密碼不會自動存入 `localStorage`，僅在使用者主動點擊「Save / 儲存」建立範本時才保存於本機。
- **更新安全保護**：`site.js` 的 `canApplyUpdate()` 呼叫 `window.isWorkspaceDirty()`，若使用者已修改輸入內容則避免自動重載洗掉資料。
