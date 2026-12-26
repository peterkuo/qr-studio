# qr-studio 素材與授權

起始架構、通用翻譯與工具來自本機 `webapp-kit`（MIT 授權，保留原聲明）。產品圖示由 `tools/icons.mjs` 程式自繪，介面圖示與內建向量標誌均為自繪簡單幾何 SVG，字型使用系統預設字型。`TaiOne` 僅作個人筆名，沿用既有商標查核紀錄。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| `qr.js`（萃取自 `webapp-kit/tools/catalog-qr.mjs`，上游為 `@paulmillr/qr` 0.3.0） | © 2023 Paul Miller (`paulmillr.com`)，MIT OR Apache-2.0（本專案選用 **MIT License**） | 可修改與再散布，須保留著作權與 MIT 授權全文（含離線單檔內嵌時保留註解聲明） | `qr.js` 檔頭、`index.html` 說明頁 Third-party notices；2026-12-26 |
| `icons/app-180.png`, `app-192.png`, `app-512.png` | 自繪幾何圖示（`tools/icons.mjs`） | MIT License（隨本專案授權） | `LICENSE`；2026-12-26 |
| 內建向量圖示（Tab / 操作 / Logo 預設標誌） | 自繪簡約線條幾何 SVG | MIT License（隨本專案授權） | `LICENSE`；2026-12-26 |
| `webapp-kit` 範本、通用 18 語系文案、離線與發版工具 | TaiOne，MIT License | MIT License | `LICENSE`；2026-12-26 |

## 歷史版本

每次封存核對原版 LICENSE、第三方素材與再散布條件，保留原始署名及完整授權。封存自乾淨的單檔，為隔離偏好、限制連線與下載加入必要程式，未新增外部服務。歷史檔不載入統計，排除重大風險版時也要撤下檔案。

## 瀏覽統計

正式站以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線瀏覽，未散布第三方統計程式。限定 `/qr-studio/` 固定路徑與標題，排除網址參數、QR 內容、Logo 與儲存範本。服務端會依其機制處理 IP 與瀏覽器資訊以辨識工作階段，見 [隱私說明](https://www.goatcounter.com/help/privacy) 與 [使用條款](https://www.goatcounter.com/help/terms)。本機預覽、離線與下載版均不啟用。
