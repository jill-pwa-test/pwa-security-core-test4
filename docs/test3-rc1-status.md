# 第 07-8-7 步：第二批候選版開發交付

版本 1.0.0-beta.1-test3-rc1；2026-12-05。僅供測試，未結案、未正式部署。授權沿用使用者本次明確授權。基準文件原文不改寫，進度更新在本文件。

## 1. 附件分段儲存與介面

- `encryptedAttachments` 以字串 ID 保存有效 head（token、rev、size、parts、step、cipherBytes、加密 meta）；每段獨立以陣列 key `['part', id, token, index]` 保存。metadata 的 `attachment-ledger-v2` 保存已提交容量，`attachment-pending-v2` 保存唯一未提交寫入的容量預留及進度。名稱、MIME 等在 meta 中加密，ID、大小、分段數、版本、token 及容量統計可見。
- AAD 綁定帳號、attachment-v2 用途、ID、revision、token、index（或 meta）；沿用 AES-256-GCM、128-bit tag、IV 帳冊與使用量上限。每段先加密、獨立交易持久化、讀回解密比對，最後 head、容量帳冊、舊分段清理及預留取消在同一交易。失敗不覆蓋原有效資料。
- 大於 4 MiB 以 1 MiB 分段；4 MiB（含）以下為單段，0 bytes 為無資料段、仍有加密 meta。保留 `secureAttachmentWrite/Replace/Delete/Read/List`，新增 `secureAttachmentReadChunks(id, callback)`、`getAttachmentUsage()`、`updateAttachmentLimits({limit,fileLimit})`、`recoverPendingAttachmentWrite()`、`onAttachmentUsageWarning`。需要已解鎖且通過安全閘門。候選版本不提供舊附件格式移轉。
- `secureAttachmentReadChunks` 依序解密、檢查有效 head、等待 callback 完成後清除可控制的 Uint8Array。callback 已取得的資料或自行複製的資料無法撤回；讀取完成前所有輸出均視為暫定。完整 Blob 相容 API 仍會組合整份 Blob，不能保證瀏覽器不保留副本。宿主避免重用已刪除的附件 ID；revision 並非跨刪除重建永久版本識別。

## 2. 容量

- 候選預設：單檔 8 MiB、有效＋預留明文總量 32 MiB、附件數 1,024（避免無限零大小附件）。設定可在正整數範圍內調低至測試邊界，不得高於上述暫定上限；不是宿主正式容量，沒有驗證 300 MiB 或其他更大值。
- 每資料庫一次候選寫入；IndexedDB 跨實例交易預留。在替換期間，新舊附件均占預留計算，超量拒絕，即使替換後淨大小可符合限制；禁止為了騰出空間先刪舊有效資料。設定降低不得低於現有有效資料，預留期間不允許變更設定。
- 統計已提交明文 bytes、已提交密文＋IV bytes、預留明文、預留密文估計、數量、80%/90%/100% 狀態。帳冊與 head 結構交叉檢查，不一致停止容量異動，不自動刪除資料。`navigator.storage.estimate()` 僅提供 Origin 級估計，不是準確 IndexedDB 實體大小或實體配額保證。實際 quota 包含 IDB metadata、IV 帳冊、記錄、候選、瀏覽器開銷等，可能提前失敗；由交易錯誤停止與回滾。輪替需暫時雙份密文，不另增加有效明文使用量，沒有實體空間預留保證。

## 3. 中斷、異常、輪替

- 安全 epoch、revision、session generation、前景期限、背景 visibility generation 及交易撤銷；已提交交易保留。未提交候選在可安全清理時自動取消；強制關閉／鎖定後預留可能保留，重新解鎖、確認後執行 `recoverPendingAttachmentWrite()`，僅清理候選，舊有效附件不刪除。取消另一實例的候選也會使其失去提交資格。不可自行修補損壞的帳冊或有效資料。
- 輪替啟動前拒絕未提交附件候選。輪替工作與候選持久化；每次續作取得新的 durable epoch，逐筆／逐段解密及驗證候選。最終交易原子切換有效記錄、附件 head、雙憑證與安全版本，清理本次被替換的分段與候選紀錄。失敗保留舊有效資料與候選；重新提供虛擬雙憑證續作。損毀候選會停止，不自動重建或刪除，需另行評估。非安全抹除或舊備份失效保證。
- 逐段處理不在 JS 中累積完整密文資料集；輪替只列舉記錄 key 與小型附件 head，最終逐個候選記錄讀取及切換；記憶體仍有 metadata/key 列表、單一資料記錄、單段明文和密文、Web Crypto 和瀏覽器內部副本。尚未實測 iPhone 峰值／系統終止，也不保證物理記憶體清除。

## 4. 專項測試工具及實際結果

| 測試 | 本次結果 | 實際瀏覽器結果 |
|---|---|---|
| 原有 Node 單元 7、新增 7 | 14/14 通過 | 不適用 |
| 既有整合 15 | Node 記憶體交易模型 15/15 | 未執行 |
| 既有 A/B/C/D 7+3+6+4 | Node 模型 20/20 | 未執行 |
| 新增 E 8、F 9、G 5 | Node 模型 22/22 | 未執行 |
| JS/MJS 語法 | 通過 | 非功能驗收 |
| 手動跨視窗、強制關閉、離線、真實 quota、記憶體 | 工具與步驟提供 | 待實測 |

Chromium 開啟本機測試頁與 data URL 均回傳 `net::ERR_BLOCKED_BY_ADMINISTRATOR`。因此以 Node Web Crypto + 自製有限記憶體交易模型補充驗證程式流程。模型序列化全部交易、模擬 key range／cursor／結束提交／回滾，不等同真實 IndexedDB 排程、瀏覽器交易存活、跨分頁持久化、實際 quota 或 iOS 背景行為，不能將模型通過當成正式驗收。實機尚無通過紀錄。測試頁中的異常注入均只限新建虛擬資料庫，並還原覆寫的 API。

## 5. 第 07-8-8 步測試入口（不代表已執行）

1. 先核對本 ZIP SHA-256、保留兩份輸入 ZIP、確定獨立測試 Origin／Repository；不覆蓋 test2 或正式環境。本次沒有部署。
2. 首頁檢查 HTTPS、IndexedDB、Web Crypto、SW；整合測試預期 DONE 15，再執行 A/B/C/D 預期 7/3/6/4。
3. 附件專項 E/F/G 預期 8/9/5，分批保存完整輸出；原型 6 項功能均納入本批測試。若失敗先保留資料、輸出與版本，停止相關測試並分析。
4. 手動實機附件頁包含共用測試網址、虛擬分段、第二段暫停、候選復原、容量設定、警示、讀取、輪替及續作。每次執行只用虛擬資料；以真實雙視窗、關閉重開、背景／前景、Safari／主畫面、離線、更新及記憶體測試補齊模型限制。真正的中斷需確認工作尚未完成，未觸發不得判通過。不可刻意填滿系統磁碟。
5. 歷史 DOC08 的所有待辦、原有 28 A/1 B 基礎結果與歷史測試紀錄均保留，不視為本版結果。正式備份還原、跨備份 IV、舊格式移轉、PBKDF2 效能、安全審核與宿主導入仍待後續，4,715 項歷史原文尚未完整追溯。本次不宣稱完整歷史規格驗證。重大安全風險、資料刪除、憑證失效及需求衝突須另行確認。
