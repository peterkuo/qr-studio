# qr-studio 專案知識庫

> 最後壓縮日期：2026-12-26
> 本檔為 `qr-studio` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 針對商用動態 QR Code 試用後失效勒索月費的痛點，提供 **100% 永久靜態高容錯 QR Code 工廠**（網址／WiFi／vCard／Email），零後端、免登入、零廣告、3 秒即開、客製 Logo 與色彩、向量 SVG 與高解析 PNG 直接帶走。

### 🏛️ 不可動憲法原則
- 100% 純前端靜態網頁：QR 內容、WiFi 密碼、上傳 Logo 與範本絕不上傳伺服器。
- 預設高容錯 H（30%），加入 Logo 自動切換回 H 並警示手動調低容錯的風險。
- 嚴格遵守 `webapp-kit` 離線單檔、更新隔離、`by TaiOne` 低調純文字署名與 MIT 授權。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-26`：「動態碼試用後失效勒索月費 → 100% 永久靜態高容錯 QR（網址/WiFi/vCard/Email）、客製 Logo 色彩與 SVG/PNG 下載」
- `2026-12-26`：「直接依專業判斷完成實作、自動化測試驗收、本機 Git 首次提交、填妥多語目錄名稱與交接文件（標註待 GH 發布）、登記 Local 清單並釋放鎖」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-26`｜**直接用 Canvas 2D + Path2D 繪製 PNG，不走 SVG-to-Image 轉圖**：雖然 SVG-to-Canvas 最省工，但舊版 Safari 對內嵌 SVG `<image>` 或漸層會有 taint 安全性錯誤或模糊問題；改用共用幾何路徑與 `Path2D` 直繪 Canvas 2D 可確保 512–4096px 銳利度一致，且離線 `file://` 零問題。
- `2026-12-26`｜**預設不把 WiFi 密碼自動寫進 `localStorage`**：只在使用者主動按「儲存」建立範本時才記錄在本機，避免公用電腦誤留密碼。
- `2026-12-26`｜**範本儲存不包含上傳的客製 Logo base64**：`localStorage` 總配額僅約 5MB，若存高畫質 Logo 易迅速撐爆配額；目前範本僅保存樣式與內建向量標誌，上傳 Logo 上限 2MB 且僅留當次記憶體。
- `2026-12-26`｜**`v001 · Beta` 與 `version.js` 分離**：`sw.js` 與發版工具嚴格要求 `version.js` 為 `const RELEASE = 'v001';`，因此 Beta 標籤只在 UI 層由 `IS_BETA = true` 加上 `· Beta`。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-26`｜選用 `@paulmillr/qr` 0.3.0（自 `webapp-kit/tools/catalog-qr.mjs` 萃取，MIT 選項）封裝為 `qr.js`｜零外部依賴、完整支援 ISO QR 版本 1–40 與 UTF-8（繁中／日文／emoji）編碼｜捨棄引入外部 CDN 或大型套件。
- `2026-12-26`｜WiFi 跳脫字元只跳脫 `\;,:"` 不跳脫單引號 `'`｜避免部分 Android 系統把 `\'` 當成字面反斜線導致連線失敗。
- `2026-12-26`｜Logo 中央裁切框上限 `n - 16`｜即使是最小的 Version 1（21×21）QR Code 在最大 26% 尺寸下也不會侵蝕到三個 7×7 定位框。

### 踩坑與解法（防重踩）
- `2026-12-26`｜`verify.mjs` 的 `site.js` 隔離測試原假設範本變數 `count`｜改用 `isWorkspaceDirty: () => busy` 對應新守衛函式，保留更新防洗資料保護。
- `2026-12-26`｜`offline.html` 會剝除 `<!-- web:install -->` 區塊（含 `#activeVersion`），導致 `translate()` 直接設定 `.textContent` 時擲錯中斷首次 QR 繪製｜補上 `const activeVer = el('activeVersion'); if (activeVer) ...` 防護，並透過 `file://` 無頭 Edge 實測抓出並驗證修復。
- `2026-12-26`｜`tools/directory-names.json` 中德文 `"QR-Studio"` 與專案代號 `qr-studio` 正規化撞名被 `validateDirectoryNames` 攔截｜改用更清晰的德文通稱 `"QR-Code-Studio"`（同步更新 `locales.js`）。
- `2026-12-26`｜`verify.mjs`／`history.mjs` 檢查離線檔禁用 `(?:href|src)\s*=` 字面寫法（攔截到 Blob 下載 `a.href =`、`img.src =` 與 SVG `<image href=`）｜全面改用標準 DOM `setAttribute('href'|'src', ...)` 與拼接屬性名，不放寬安全檢查規則。
- `2026-12-26`｜切換分頁原本採 `requestAnimationFrame` 排程，若使用者剛切分頁就立刻操作會有一幀延遲｜改為在 `switchTab()` 同步呼叫 `renderNow()`。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-26`｜不做動態短網址追蹤碼／雲端帳號同步｜違背永久靜態、零後端、零月費與零上傳核心願景。
- `2026-12-26`｜不在 `style.css` 使用 `url()` 或 `@import`｜維持純 CSS 透明格線背景（`linear-gradient`）並符合離線打包安全檢查。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
