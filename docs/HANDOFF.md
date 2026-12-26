# qr-studio 接手紀錄

> **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**

## 施工前查核與適用條件

- 查核日期：2026-12-26（台灣時間）
- 規範依據：`webapp-kit/AGENTS.md`、`docs/TASTE.md`、`languages.md`、`legal.md`、`publishing.md`（已快照至 `docs/WEBAPP-RULES.md`）。
- 產品分類：**(C) 可泛化全球工具**（無硬法規地區限定，不標記 `data-region`）。
- 授權範圍：使用者已於當次明確授權一次完成建置、自動化測試驗收、本機 Git 首次提交、填妥 18 語目錄名稱與交接、登記 Local `catalog.mjs` 與釋放鎖，嚴禁本對話自行執行 `gh repo create` 或推送 GitHub。
- 主要裝置：桌面與行動裝置 RWD（桌機 1280×800 雙欄工作室／手機 390×844 與橫向 844×390 單欄堆疊、無水平溢位、觸控區 ≥ 44×44px）。無需鏡頭或特殊硬體權限，無 40MB+ AI 模型或 FFmpeg.wasm。
- 分享二分（R053）：QR Code 工廠屬成果／生成器工具，分享按鈕位於主預覽卡匯出區。

## 預覽編號與版號

- `version.js`：`const RELEASE = 'v001';`
- 畫面顯示：`v001 · Beta`（`app.js` 內 `IS_BETA = true`，同步顯示於頁首與「？」歷史版本區）。
- `offline.html`：由 `node tools/prepare-preview.mjs` 產生，完整內嵌 `version.js`、`locales.js`、`qr.js`、`app.js`、`style.css` 與 MIT 授權全文。

## 檔案分工與資料保存

- `index.html` / `style.css` / `app.js`：雙欄 RWD 工作室介面、4 類 payload 產生器（URL／WiFi／vCard／Email）、SVG 與 Canvas 2D 共用幾何渲染引擎、WCAG 對比度偵測、Logo 上傳與內建向量標誌、本機範本與 JSON 備份。
- `qr.js`：萃取自 `webapp-kit/tools/catalog-qr.mjs`（`@paulmillr/qr` 0.3.0，MIT 授權），提供 `QrEncode` 與 `QrEncode.inspect`。
- `locales.js`：保留 18 語系完整範本通用文案與各語系 `appName`，`en` 與 `zh-TW` 具完整 QR Studio 操作介面文案（Beta 期其餘 16 語系進階控制項先以英文 fallback）。
- `sw.js` / `site.js` / `download.js` / `versions.js`：瀏覽器自動查版與安裝版手動更新快取隔離、`isWorkspaceDirty()` 更新防洗資料保護、GoatCounter `/qr-studio/` 統計隔離、離線單檔與歷史版本載入。
- `tools/icons.mjs` / `icons/app-{180,192,512}.png`：程式自繪深松綠底象牙白 QR 定位框圖示（後續切勿覆蓋自訂圖示）。
- `localStorage` 鍵：`qr-studio.language`（語言偏好）、`qr-studio.presets`（使用者主動儲存的範本，最多 50 組，含損毀 JSON 自動容錯）。WiFi 密碼預設不寫入儲存，僅在使用者主動點擊儲存範本時記錄。

## 歷史版本

- 首版 `v001`，`history/index.json` 為 `[]`，`tools/blocked-versions.json` 為 `[]`。

## 正式站瀏覽統計與意見箱

- GoatCounter：端點 `https://taione.goatcounter.com/count`，限定正式站 `https://peterkuo.github.io/qr-studio/` 及其 `index.html`，固定路徑 `/qr-studio/`、標題 `qr-studio` 與隨機防快取值，零私人參數，本機／離線／下載版不計數。
- 意見箱連結：「？」說明頁底部保留 `https://peterkuo.github.io/webApps/feedback/?app=qr-studio&lang=en`（執行期更新為 `v=v001` 與當前語系），`offline.html` 完整保留並在白名單內。

## 共用測試清單與公開目錄（待 GH 發布員接手）

- **Local 測試清單**：已完成 `node tools/catalog.mjs --add qr-studio` 與 `--refresh`（登記於本機 `webapp-kit/catalog.local`）。
- **GitHub 公開目錄 `tools/directory-names.json`**：18 語系當地名稱皆已填妥並通過 `validateDirectoryNames` 驗證。
- **待 GH 發布員單線處理項目**：
  1. 建立公開儲存庫 `peterkuo/qr-studio`（`main` 分支）並推送本機首次提交。
  2. 啟用 GitHub Pages（來源：`main` 根目錄），設定英文 About 與 Website（`https://peterkuo.github.io/qr-studio/`）。
  3. 線上驗收 `https://peterkuo.github.io/qr-studio/`、`version.js`、`offline.html` 與 GoatCounter 請求隔離後，透過 `directory-queue.mjs` 投遞並收錄至 `webApps` 公開清單（分類：生產力／商業辦公，無 `data-region`）。

## 本機預覽與測試指令

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## 已測項目與結果（2026-12-26）

- `node tools/prepare-preview.mjs`：通過（`Preview v001`，同步重建 `offline.html`）。
- `node --test tools/verify.mjs`：**19/19 通過**（含 18 語系完整鍵值、離線單檔乾淨度與 MIT 授權、`history.mjs` 隔離、`sw.js` 瀏覽器／安裝版更新隔離、GoatCounter 隱私隔離、18 語 `tools/directory-names.json` 驗證、預覽伺服器放行清單、無孤兒控件）。
- `webapp-kit/tools/stability-lint.mjs qr-studio`：**0 error / 0 warn**（刪除暫存驗證腳本後）。
- `webapp-kit/tools/stability-smoke.mjs qr-studio`：**5/5 gates 通過**（乾淨載入、損毀 `localStorage` 自癒、3 視窗不溢位、離線操作、惡意連點）。
- 無頭 Edge CDP 端對端驗證（測完已刪除暫存腳本 `_verify_e2e.mjs`）：**全數通過，0 `console.error` / `pageerror` / 失敗請求**。涵蓋：
  - 桌機 `1280×800`、手機直向 `390×844`、手機橫向 `844×390` 零水平溢位、主按鈕與導覽列皆 ≥ 44×44px 並通過 `elementFromPoint` Hit-Test。
  - `v001 · Beta` 與純文字不可點擊 `by TaiOne` 顯示正確；預設範例 `v5 · 37×37 · ECC H · 35 B` 開箱即顯示。
  - 四分頁流程（URL 含中文、WiFi 特殊字元 `\;` 與 `\:` 跳脫、vCard 3.0、Email `mailto:`）、漸層與四種碼點／定位框造型、低對比度警示、Logo 自動切回 H 容錯與手動調低警示、1024px PNG 繪製輸出（158,088 bytes）、原始編碼抽屜、說明頁意見箱連結（`?app=qr-studio&v=v001&lang=...`）。
  - 範本儲存 → 重載持久化 → 刪除、`de`（`QR-Code-Studio` 最長字）與 `ar`（RTL）在 `390×844` 不爆版。
  - 直接以 `file://` 開啟 `offline.html` 完整互動無錯（已修正初測抓到 `#activeVersion` 在離線單檔被剝除造成 `null` 的問題）。
- 實機待測項目：iOS Safari / Android Chrome 實機加入主畫面名稱與安裝版更新、實體相機／掃碼槍對不同配色與 Logo 尺寸掃描測試、舊款 iOS 裝置 4096px PNG 匯出記憶體測試、正式站上線後 GoatCounter 請求入帳核對。

## 已知限制與下一步

- Beta 期僅 `en` 與 `zh-TW` 具完整進階控制項翻譯；轉正（移除 `Beta`）前須補齊其餘 16 語系翻譯、並執行 5 角色黑盒假人驗貨（Persona QA）。
- 匯入／儲存含自訂上傳 Logo 的範本時，目前僅保存樣式與內建向量標誌（不含大型 base64 圖片，避免撐爆 `localStorage` 5MB 配額）。
- 下一步：由常駐窗口「GH 發布員」依序單線建倉、推送、啟用 Pages 與投遞 `directory-queue`。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T13:11:28.338Z
- **GitHub 儲存庫**：https://github.com/peterkuo/qr-studio（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/qr-studio/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs qr-studio --sync --queue` 投遞至 `webApps` 待合批收錄。
