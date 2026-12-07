# PWA Security Core — V1.0.0-beta.1-test3-rc1

第二批開發測試候選版。只可使用新建、獨立的虛擬資料庫及憑證。尚未通過實際瀏覽器、iPhone 或正式安全驗收；禁止正式部署、宿主導入及正式資料。沒有修改任何輸入 ZIP、正式 PWA 或遠端 Repository。

## 快速測試

- `npm test`：Node 原有 7 項及新增 7 項單元／Web Crypto 測試。
- `npm run test:model`：執行實際核心程式搭配 Node 記憶體交易模型；不是實際 IndexedDB，不等同瀏覽器驗收。
- 待第 07-8-8 步另行安排獨立測試 Origin。首頁依序有既有整合測試、既有四組專項、附件 E/F/G 專項及手動附件實機專項。只用虛擬資料，不覆蓋 test2-rc3 或 partial。
- 詳情、操作順序、限制及待驗證事項：`docs/test3-rc1-status.md`。實際測試輸出：`docs/test3-rc1-node-results.txt`、`docs/test3-rc1-model-results.txt`、`docs/test3-rc1-browser-results.txt`。

## 基準保存

原始驗收基準 test2-rc3，接續基準 test3-rc1-partial。兩份原始 ZIP 的 CRC 通過，實際 SHA-256 見 `docs/test3-rc1-input-sha256.txt`；其中 rc3 與 partial 的內部紀錄相符。partial 自身先前無獨立可信 SHA-256 供比對，本次計算值作為接續基準。歷史 README 保留於 `docs/test3-partial-README.md`，原型測試程式保留於 `docs/test3-prototype-attachments.js.txt`，原有全部 docs 與 DOC01–08 原文保存於 `docs/spec-baseline/`。歷史 4,715 項未取得逐項原文，不能宣稱完整追溯。

## 版本隔離

新增 `test3rc1:` 資料庫名稱前綴，附件格式 2，資料庫 schema version 1（沿用 store）。不移轉、讀取、清除或覆蓋 `test2:` 或 `test3:` 舊資料庫。SW 使用 `security-core-test3-rc1-final-shell-1`，不刪除舊快取。獨立 Origin 才是部署安全邊界；同 Origin 的路徑與資料庫前綴不提供安全隔離。
