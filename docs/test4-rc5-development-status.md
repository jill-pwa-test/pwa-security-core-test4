# Security Core test4-rc5 開發紀錄

日期：2026-12-27（台灣時間）。版本：1.0.0-beta.1-test4-rc5。性質：第三批修正開發候選版，尚未授權測試部署或實機還原，第三批整體驗收尚未結案。

## 一、開發依據與保護範圍

- rc4 原始 ZIP：pwa-security-core-v1.0.0-beta.1-test4-rc4.zip，SHA-256：47ceb6c88b18ced79f65da04599b7596a9384c04e795b5c78790e85924d8ea93；129 個檔案、CRC 正常。獨立工作目錄開發，保留原始 ZIP、SHA-256、原有檔案及 79 份既有 docs 檔案（含 DOC01～DOC08 八份原文）。
- 沿用 BF01～BF06、ST-P01～ST-P06、INT01～INT12、I01～I07、INT-V01～INT-V16、CE01～CE12、IT01～IT09、AT01～AT12、AT-P01～AT-P08、CR01～CR15、WD01～WD08 及全部既有規格、測試證據與待驗證事項。既有逐項規格全文未全數出現在本次可讀的資料，故保留既有識別與驗收狀態；下列新增測試代號與實作群組不視為原編號一對一完成證明，部署前須核對原始規格。
- 保留 rc4 139 項開發測試、116 項規劃驗收（Windows Edge 109 通過／7 有條件、iPhone 自動測試 103 通過；不同環境的驗收不能互相替代）。保留 BUG-T4-003 有條件結案、BUG-T4-004 P1 未結案。保留各階段既有候選及待驗證事項，不重新計算歷史候選總數。
- 未連線使用使用者的瀏覽器或 A～R 資料庫、未改動任何既有候選、未清除快取、未使用正式資料、未部署 GitHub、未變更正式規格、未執行真實 IndexedDB 還原或實際交易中斷。所有可執行測試僅使用 Node 記憶體模型、獨立虛擬資料及已授權保留的 O-B1/O-S1 ZIP 唯讀副本。

## 二、本版修正

| 主題 | 檔案／行為 | 開發狀態與限制 |
|---|---|---|
| BF：ZIP File/Blob 讀取 | src/backup-input.js、backup-format.js、backup.js、core.js | 以原始 Blob/File 作為輸入，檢查有效且固定的 size、分段範圍與實際回傳長度。捕捉 ZIP_LIMIT 原因與讀取階段（檔案型態、大小、讀取長度、size 變更），回傳受控診斷，不記錄密碼、金鑰、明文、裝置路徑。 |
| BF：手動頁選取一致性 | src/backup-selection.js、tests/backup-manual.js | 操作開始之前固定 target/safety File、來源識別及明確確認欄位，核心準備過程不重新從 FileList 取檔；以 change 事件修訂計數撤銷資格，提交前一次取檔並比對原候選選取，不會自動採用舊候選。仍保留核心安全備份 receipt、fingerprint、重新讀取、加密／政策／容量檢查。 |
| BF：獨立唯讀檔案工具 | tests/file-diagnostics.html / .js / -ui.js | 原 ZIP 重複讀取、header、加密內容掃描、fingerprint 比對。只接受明確確認的 test4-manual 虛擬測試檔，工具使用公開虛擬測試密碼衍生規則。沒有 IndexedDB 開啟、候選建立或提交 API。此工具不是完整還原流程，也不證明安全備份提交資格。 |
| ST：預期存在資料庫安全開啟 | src/storage.js、core.js | 新增 initialize({intent:'existing'}) 與 initialize({intent:'new'})。前者禁止建庫與升級、缺失或 schema 異常或空白／不完整即停止；後者只接受新的資料庫。已存在且完整資料庫開啟後維持 LOCKED。以 inventory 預檢及 upgrade 事件阻擋意外建庫；無 inventory API 時，以禁止 upgrade 的方式拒絕。 |
| ST：使用者介面保護 | tests/backup-manual.js、attachment-manual.js、demo/demo.js | 帶已知識別開啟使用 strict existing，首次進入新識別必須由使用者手動建立。舊 demo 固定識別仍可安全開啟既有完整 V2，但若不存在或 schema 舊即停止，另建虛擬 demo 使用新 UUID。新識別若在建立前重開，視為預期存在而停止；勿重建同一 ID。 |
| ST：持久性資訊 | src/storage-persistence.js | 只呼叫 persisted()，回傳 PERSISTED / NOT_PERSISTED / UNKNOWN；不呼叫 persist()、不保證永久保存。顯示加密備份提醒。 |
| INT：中斷還原專項 | tests/interruption-tool.html / .js、interruption-plan.js、interruption-worker.js、rc5-interruption-harness-model.mjs | 工具獨立於核心，三層級如下，不在正式程式加入故障注入。第二層由 Worker 內新建隔離 fixture，只允許預定注入點，需手動輸入授權文字並再次確認，保留 fixture 及候選。 |
| 版本 | VERSION、package.json、index.html、manifest、SW | 版本識別 rc5；新 cache security-core-test4-rc5-shell-1，41 個快取項，維持 manifest id/start/scope 與 DB prefix/schema 2，不清除 rc4 或更早快取。 |

相容決策：既有 SecurityCore.initialize() 預設 compat 仍保留舊 V1→V2 路徑及 API 行為，並非已知識別的安全開啟保證；上述手動頁採明確 intent。後續宿主導入須按各宿主資料規格採用 explicit intent；不能把本次防誤初始化視為所有可能的儲存遺失均可偵測。已存在完整帳號但部分內容遺失的情境仍需基準核對。新資料庫 schema 版本為 2，不強制升級已知舊版資料庫。

未改變 PBKDF2、AES-GCM、IV、備份政策、歷史金鑰、舊版資料相容、附件限制、資料集原子提交及提交後鎖定程序。原 8 MiB 單檔、32 MiB 附件、8 MiB 紀錄、40 MiB 合計、64 MiB ZIP、4096 entries、1 MiB chunk 不變。無降低安全條件或容許略過安全備份的修改。

## 三、開發測試紀錄

| 測試 | PASS | FAIL | 說明 |
|---|---:|---:|---|
| 既有 Node 單元 | 29 | 0 | 原始六組 Node 測試 |
| 既有功能回歸 | 57 | 0 | 整合 15＋安全核心 20＋附件 22；Node 交易模型 |
| B01～B16 | 16 | 0 | Node 交易模型 |
| SB01～SB13 | 13 | 0 | Node 交易模型 |
| BC01～BC20 | 20 | 0 | Node 交易模型 |
| 既有 UI-M01～M04 | 4 | 0 | DOM／交易模型，非真實 Safari UI |
| 原有合計 | 139 | 0 | 既有斷言保留 |
| RC5-F01～F12 | 12 | 0 | ZIP 輸入、長度、錯誤原因、階段、fingerprint、固定選取 |
| RC5-ST01～ST07 | 7 | 0 | 缺失、空白、已存在、舊 schema、inventory、模型 fallback、持久性資訊 |
| RC5-T01～T04＋七個純模型注入情境 | 11 | 0 | 唯讀檔案工具與原子性期望模型 |
| 七個實作注入點 Node 交易模型 | 7 | 0 | 使用獨立虛擬 fixture 與同一 Worker 測試邏輯；actualControlledAbort=false |
| 新增合計 | 37 | 0 | 非實際 IndexedDB 中斷 |
| 開發自動測試總計 | 176 | 0 | 本次開發自動測試，不是跨裝置驗收數 |

原始 O-B1、O-S1 ZIP 唯讀核對（額外證據，不併入 176）：各 1305 Bytes，兩份 SHA-256 對歷史基準一致，10 個檔案診斷階段皆通過（輸入、fingerprint、header、scan、重讀各兩份）。使用 Node File/Blob；**並非 Safari 原生選檔、準備候選及安全備份 receipt 路徑的實測重現**。
- O-B1：329c40741846cdee7f175b0eec81b6c9581c974c57b9ec60fd2f7c9175fad415
- O-S1：64ec7af5a957059da24a39dc895fe06f32e0b5964a2cf2cdc937aad186c707e9

瀏覽器 smoke（不執行還原／中斷）已準備 tests/rc5-smoke-browser.py；本次嘗試啟動獨立本機 Chromium，因執行環境 /usr/lib/chromium/chromium 不存在未能開啟頁面，狀態 PENDING，不算 PASS。沒有使用真實裝置或既有使用者瀏覽器，也沒有繞過環境限制。

詳細結果：docs/test4-rc5-logs/。原始規格與程式完整性核對另見 rc5-static.log。

## 四、中斷還原工具三層級

1. 第一層，純狀態模型與 Node 交易模型：7 個注入情境均通過；驗證原有作用中指標、紀錄／附件、歷史、原憑證及安全狀態未變，候選僅依情境留 STAGING、READY 或尚未建立。因模型不是 IndexedDB，不判定真正原子性已通過。
2. 第二層，受控 IndexedDB：tests/interruption-tool.html。獨立 Worker，每次建立全新 security-core-test4:rc5-interrupt-{UUID}；不接受原資料庫名、上傳備份或真實憑證、不清除資料或取消候選。啟動前須另行取得明確授權，並輸入 RUN_CONTROLLED_FAULT 與確認。每次單一情境，工具僅在其 fixture 的 objectStore.put 目標攔截；離開測試區不執行。尚未實際執行。以下為本次獨立實作情境（非既有 I01～I07 的逐字對照）：
   - before-staging：STAGING 建立交易。
   - prepare-record：候選紀錄。
   - prepare-attachment-part：候選附件分段。
   - prepare-attachment-head：候選附件 metadata。
   - prepare-ready：READY 狀態轉換。
   - commit-before-pointer：提交指標寫入前。
   - commit-after-pointer：提交指標寫入請求已排入同一交易後、交易完成前。
3. 第三層，實機中斷：待獨立授權後，以全新虛擬環境另行安排；先核對原 ZIP、資料庫清單及預期基準，用工具取得真實交易進度證據；分開執行準備及提交中斷、重開後唯讀核對、確認原有資料及憑證、作用中指標、歷史、候選。任何未能確定中斷命中的情形列待驗證，不能視為通過。不得重複提交、取消候選或清除快取。

本次工具停止原則（沿用歷史六項停止條件，新增實作描述供核對）：未獲授權或非新隔離 fixture；注入點無法證明命中一次；操作未按預期拒絕；作用中資料／指標／憑證／歷史異常；候選狀態異常；Worker 或環境故障、規格衝突。發生即停止後續，保留證據；禁止實機環境自動重試。實機 UI 的各狀態及工具可用性列為待驗證。

## 五、尚未結案事項與建議次序

- BUG-T4-004（IOS-ERR01）P1：根本原因仍未確認。修正為防禦性讀取與診斷措施；不可因 Node 測試成功降低優先級。後續在新虛擬環境，以 rc4 O-B1/O-S1 副本唯讀工具驗證，另建立 rc5 虛擬備份；原始 O 環境不補建、不還原。依原規格驗證 Safari FileList/File/Blob、選取與等待、核心安全備份讀取、ZIP_LIMIT 觸發階段、準備候選，實際還原須再次取得授權。
- ST-P01～ST-P06：保留既有 ST-P02、ST-P03 在 R 的原版本實測通過紀錄；rc5 重新驗證仍待安排。iPhone 一般／私密、PWA 獨立儲存、資料庫消失與空白原因、持久性風險、同 Origin 的上下文切換與不同裝置資料保存均不以此次模型替代。歷史環境 O、P、Q 狀態與原始證據保留。
- 中斷還原 INT/IT/AT/CR：保留原規格與未驗證事項，實際 Worker／瀏覽器中斷及重開、兩種提交邊界的 IndexedDB 原子性實測待後續授權。INT-V01～INT-V16 與 CE01～CE12 尚須逐項對照，不能以 37 項新增測試直接抵銷條件。
- Mac Safari、iPhone 第 5-5／5-6 及其他尚未完成驗收，繼續保留。Windows Edge、Mac Safari、iPhone Safari 新版本實機驗收均待部署授權後完成。保留既有 116 項基準，不重複已通過且不受改動影響的項目，仍須做必要回歸及版本間隔離核對。
- 下一階段：開發產出安全總檢核（唯讀，ZIP／SHA-256、原規格、版本與差異、測試分類、候選隔離、未驗證風險與部署前條件），待使用者確認才進入部署授權審查。此版僅開發候選版，不能部署正式區或宣告整體驗收完成。
