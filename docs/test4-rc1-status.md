# V1.0.0-beta.1-test4-rc1 第三批開發及測試紀錄

日期：2026-12-07。步驟 07-9-12。狀態：已產生測試候選版；**有條件完成程式開發，尚未完成真實瀏覽器、實機及正式安全驗收**。

## 1. 基準與授權

開發來源為 test3-rc2，SHA-256 `252e914d7aa4ee3089f3fba8fef00b54e085b9ee47c6e5fff7803effeb2e7e66`。五份輸入 ZIP CRC 全部正常，實際 SHA-256 見 `test4-rc1-input-sha256.txt`。DOC01～DOC08 與來源 ZIP 逐位元相同，保留原有文件及測試。未修改任何輸入 ZIP、清除既有資料庫、移除 PWA、刪除歷史資料、操作正式資料或正式憑證，亦未部署。舊版 4,715 項完整原文仍未取得。

## 2. 程式實作範圍及設計差異

| 功能 | 實作位置及現況 |
|---|---|
| BF、BP 備份格式／政策 | `backup-policy.js`、`backup-format.js`、`backup.js`；REQUIRED／OPTIONAL／NONE，預設強制加密，獨立備份 DEK、Salt、PBKDF2 600000、AES-GCM、AAD 綁定 header 雜湊及項目名稱、驗證完整清單。非加密須宿主分類與結構檢查、明確確認；SHA-256/CRC 不證明來源。 |
| RT、RK、IVB 資料還原 | `core.js` 私有方法內實作（未另建 `restore.js`，避免暴露核心授權及金鑰）。候選資料逐筆加密、讀回驗證、完整清單掃描、同一 IndexedDB 交易切換 pointer、credentials、ledger、epoch/revision。重新登入後驗證使用中資料，異常拒絕解鎖；不自動回滾。 |
| HK 歷史金鑰 | `history.js`、`core.js`。各歷史資料集 DEK 由目前 DEK 加密封裝，驗證歷史 key/verifier，輪替目前 DEK 時同步重新封裝。歷史資料維持唯讀，可匯出加密歷史備份再經受控還原；若還原後驗證失敗，可用雙憑證走受控歷史匯出，不直接切回舊資料。沒有自動清理。 |
| LM 舊版相容 | `legacy-migration.js` 按原始 finance beta.1 vault/main 結構、原始 UTF-8 密碼、原始小寫 HEX PBKDF2 復原金鑰、無 AAD 解密，將五分類轉為 `finance:<category>:<id>` 逐筆紀錄，保留 item 欄位；未知頂層結構拒絕。來源唯讀，匯出新版加密快照再還原。 |
| EP、CP、MM | `backup-capacity.js`、`core.js`、`backup.js`。使用原子 dataRevision／安全 epoch／資料集指標／附件待提交狀態，採樂觀一致性檢查，並行修改時拒絕，非阻擋所有寫入的全域鎖。處理中斷留候選狀態；未提交候選可明確取消。容量估算、附件分段、單一循序加解密、ZIP 限額。 |
| 版本與資料庫 | BL01 README、BL02 checkCompatibility 已更新。原資料庫前綴不變；V2 新增三個 store；SW 及 VERSION、package.json、manifest 更新。 |
| 測試 | 既有測試保留；新增 10 項 Node 測試、B01～B16 專項、自動測試頁及手動實機專項頁。 |

使用 `createBackup({mode,password,safety,confirmPlain})` 建立備份；`inspectBackup(file)` 初檢（verified:false）、`validateBackup(file,...)` 完整檢查；`prepareRestore(file,{password,masterPassword,recoveryKey,confirmPlain})` 建立候選；`commitRestore({token,confirm,savedSafetyFile})` 提交。已有資料時先以 `createBackup({safety:true,password})` 建立加密安全備份，必須保存並重新選取相同檔案，不能使用舊資料版本的備份。空白 PWA 先初始化獨立帳號及憑證後還原。成功提交撤銷舊登入工作階段，重新登入驗證。`getOperationStatus`、`cancelOperation(token,{confirm:true})` 僅允許取消未提交候選；`listHistoricalDatasets`、`createHistoricalBackup`、`exportHistoryAfterRestoreFailure` 提供歷史資訊與加密匯出。`inspectLegacyData`、`createLegacyBackup`、`prepareLegacyMigration`、`commitLegacyMigration` 提供舊版唯讀快照移轉。

政策由 `new SecurityCore(name,{host,policy,validateRecord,validateAttachment,allowPlainRecord,allowPlainAttachment})` 設定。宿主必須自行定義嚴格 schema、關聯、敏感分類及必要的轉換；非加密要求驗證器與允許規則皆明確回傳 true。可疑項目拒絕，不自動降級。模組不能對抗同源惡意程式。備份不匯出安全設定、登入限制或帳密／日常 DEK／KEK；宿主業務設定須透過其業務紀錄保存。本版未另外匯出帳號識別清單。備份密碼使用獨立輸入及 KDF，不自動沿用登入憑證；目前未比對使用者是否自行選擇與登入密碼相同的字串，須在驗收前處理或提醒不得重用。此為尚待處理的安全細節，不宣稱 SD01 完整驗收。

初期候選上限：單附件 8 MiB，附件總量 32 MiB，業務資料 8 MiB，原始總量 40 MiB，ZIP 64 MiB，ZIP 項目 4096，附件 ZIP 分段 1 MiB。日常附件沿用 4 MiB 門檻／1 MiB 分段，單筆 JSON 可能整筆處理至 8 MiB，ZIP 使用 Blob 組裝而非真正串流到檔案。容量估算非保證，沒有實機效能證據；歷史估算非精準實際使用量。跨 Origin 只能匯入匯出時驗證的獨立快照，不能保證來源之後沒有寫入；同 Origin 提交前重查 revision 但不同 DB 交易不能原子鎖住來源。須由使用者停止來源寫入，LM09 完整驗證保留。舊版原始記憶體驗證等待狀態不能跨程序讀取；舊版 JSON 備份格式未取得，暫緩。未設定任何正式 PWA 政策或宿主轉換器，未宣稱各 PWA 已相容。

## 3. 自動測試證據

| 項目 | 實際結果 | 檔案 |
|---|---|---|
| Node 單元/Web Crypto（既有14＋新增10） | 24/24 通過 | test4-rc1-node-results.txt |
| 原有回歸交易模型 | 57/57 通過 | test4-rc1-regression-model-results.txt |
| 第三批 B01～B15 交易模型 | 15/15 通過 | test4-rc1-backup-model-results.txt |
| B16 V1→V2 模型獨立執行 | 1/1 通過 | test4-rc1-upgrade-model-results.txt |
| 第三批 smoke 模型 | 10/10 通過（早期開發檢查，不另計必要驗收） | tests/backup-model-runner.mjs |
| 語法檢查（含 inline module） | 31/31 通過 | test4-rc1-static-results.txt |
| 文件及 SW 靜態核對 | DOC01～08 8/8 未變，SW 路徑存在 | test4-rc1-static-results.txt |
| 真實 Chromium／IndexedDB | 未完成；本地 HTTP 及 file 導航 ERR_BLOCKED_BY_ADMINISTRATOR | test4-rc1-browser-results.txt |
| Windows Edge／iPhone Safari／主畫面 PWA | 尚未執行 | 待 07-9-13 後實機驗收 |

第三批 B01～B15 完整模型測試在相同功能程式上曾通過；後續整批重跑因執行環境時間限制於 B07 途中中止，保留 `test4-rc1-backup-model-retry-incomplete.txt`，不視為全數重跑通過。B16 另行測試通過，因此 16 項的模型證據分兩次取得，非同一次完整測試。`tests/model/idb-model.mjs` 為 Node 簡化模擬，並非瀏覽器交易時序、安全或容量證明。

## 4. T01～T20 追蹤與實機專項

T01～T20 全部保留。B01–03/B10/B13 覆蓋政策及非加密；B04–08 覆蓋覆寫、版本衝突、鎖定、新 DEK；B09/B14/B15 覆蓋歷史金鑰及復原；B11 容量；B12 舊版快照；B16 升級。Node 新增測試涵蓋 ZIP 結構、雜湊、密碼、來源 host、竄改、未知項目、舊版 KDF。尚未取得真實瀏覽器證據，不以模型替代必要驗收。

建議順序：
1. 第 07-9-13 步先靜態複核並確認獨立 HTTPS 測試 Repository；不直接上傳正式區，也不替換第二批已驗收環境。
2. Windows Edge 首頁先跑既有 57 項回歸與 B01～B16 自動專項，保存完整輸出及版本；再開第三批實機專項。
3. 手動建立 REQUIRED 虛擬帳號、新增公開資料、加密下載、修改資料、建立並保存安全備份。重新選取原備份及安全備份後準備候選，先讀原資料，確認覆寫再提交，重新解鎖核對。不能省略安全備份。
4. OPTIONAL、NONE 分別另建新測試識別，確認普通非加密、敏感混合拒絕、REQUIRED 拒絕非加密、NONE 仍可建立安全加密備份。測試識別及憑證為公開可推導的虛擬值，不可使用真實資料。下載檔以系統介面重新選取核對。
5. A 準備候選，B 同測試識別寫入後 A 提交應拒絕；強制關閉後重新開啟，原資料及持久化候選狀態應正確；僅在確認沒有進行中的作業後取消指定未提交候選，不清除資料庫。驗證歷史資料匯出及輪替後仍可解密。
6. 舊版虛擬 vault 匯出，於同一測試區或另一獨立 Origin 以來源 UUID 選取備份；跨 Origin 明確確認停止來源寫入及接受快照。不能用本工具讀取真實舊資料。
7. iPhone Safari 及主畫面 PWA 依同一流程驗證下載、選檔、離線、背景鎖定、關閉重開、資料及歷史保存。先測小資料，再測 4 MiB＋1 Byte 附件及單檔超限；不宣稱實際儲存空間不足或記憶體極限已測。可下載手動操作紀錄。

## 5. 待處理及結案限制

保留全部 DOC08、HR01～HR10、BK01～BK07、PV01～PV10、第二批並行交易、iPhone 多視窗、輪替直接證據／中斷續作、單檔超限實機、實際空間不足、記憶體效能等待驗證事項。BL01、BL02 程式已修正，仍待真實回歸。額外限制：真實 IDB 升級／舊版 SW 阻擋、密碼重用、實機選檔造成授權撤銷、跨 DB 來源一致性、跨裝置快照、歷史金鑰管理及安全審核、宿主敏感分類及資料關聯驗證均待驗收；不將資料遺失、未授權提交、IV 重複或金鑰失效以有條件結案取代。初期候選不宜套用正式 PWA。不得自動清理原資料或歷史資料。
