# PWA Security Core V1.0.0-beta.1-test4-rc5

第三批「共用備份、還原及舊版資料相容」測試候選版。僅限專用測試 Repository（同 Origin 的命名區隔並非安全邊界）、虛擬資料與虛擬憑證；**禁止正式部署、宿主正式導入及真實資料操作**。尚未完成真實 IndexedDB、Windows Edge、iPhone 或正式安全審核。

## 測試入口

在獨立 HTTPS 測試區部署本 ZIP 根目錄後，從 `index.html` 開啟：

1. 原有瀏覽器整合、專項及附件回歸測試（既有 57 項）。
2. 第三批自動專項 `tests/backup-suite.html`（B01～B16）。
3. 第三批實機專項 `tests/backup-manual.html`（政策、備份下載、還原、跨視窗、歷史金鑰、舊版快照、容量）。

4. 安全備份修正自動專項 `tests/safety-suite.html`（SB01～SB13）。

5. 提交資格修正專項 `tests/commit-suite.html`（BC01～BC20；API 與真實 UI 分開驗收）。

Node 可執行 `npm test`、`npm run test:model`、`npm run test:backup:model`、`npm run test:safety:model`、`npm run test:commit:model`、`npm run test:commit:ui:model`。交易模型不是實際 IndexedDB；實際測試狀態、操作方式及限制見 `docs/test4-rc4-status.md`。

## 安全與版本

保留 test3-rc2 基準 ZIP 及 8 份核心規格原文；本包不包含任何真實資料或憑證。改用 `security-core-test4:` 資料庫前綴，非破壞性 schema 1→2 新增 `datasetRecords`、`datasetAttachments`、`history`。既有 Object Store 不刪除；初始資料仍可由原 store 讀取。還原候選採新資料集，提交時原子切換指標、金鑰封裝及安全版本。Service Worker 使用獨立 test4-rc5 快取，不清除舊快取。舊版視窗阻擋與升級流程仍須實機驗證。

備份政策預設 `REQUIRED`，`OPTIONAL` 與 `NONE` 由宿主可信設定提供。非加密匯出／匯入須宿主資料驗證及明確的非敏感允許規則；未知或敏感項目拒絕。覆寫前安全備份仍必須加密且重新選取保存的檔案核對。ZIP 只支援本版本 STORE 格式，不解壓至檔案系統。

原始金融管理 beta.1 尚無舊版 JSON 備份檔案功能；只實作已取得證據的 `vault/main` 舊資料庫相容及加密快照。其他舊版 JSON 格式待補資料。跨 Origin 無法直接核對來源後續寫入，必須以明確確認的匯出快照處理。舊資料與歷史金鑰不自動清理。

## rc5 安全準備與專項工具

- 備份／附件手動測試：帶識別的連結是「預期存在」；若資料庫不存在、空白、不完整或 schema 不合即停止，不再自動建立帳號。新增測試請由不帶識別的頁面或「另建」按鈕產生新的 UUID，再明確建立虛擬帳號。重新整理尚未建立的新識別即視為預期存在，不可就地補建。示範頁另建識別同理。
- 核心 API 新增 `initialize({intent:'existing'})` 和 `initialize({intent:'new'})`，宿主必須明確選擇；未指定仍保留原有 compat API（含原有 V1→V2 升級流程），不得當作既有資料存在的保證。
- `tests/file-diagnostics.html` 僅檢查選取的虛擬加密 ZIP，不開啟 IndexedDB，不驗證安全備份 receipt 或提交資格。
- `tests/interruption-tool.html` 第一層純模型及 Node 交易模型可執行（`npm run test:rc5:interruption:model`）；第二層在新建隔離 Worker 資料庫上受控中斷，必須另行授權後才能執行；第三層真實瀏覽器中斷仍待規劃實測。
- 持久化狀態僅讀取；不主動請求 persist()，不保證永久保存。舊快取及候選均保留。
- rc5 開發與驗收限制見 `docs/test4-rc5-development-status.md`。
