# V1.0.0-beta.1-test2 — 第一批部分開發快照
僅供開發檢查，不是第一批完成版。禁止正式資料、正式憑證、宿主導入及正式部署。建議先完成剩餘安全設計及檢查再部署測試。
原始 test1 SHA-256: 3e0e647393c729de23107e485103646b4daa8644763741becabdf2c52870c239
所有既有規格、28 A / 1 B 基礎結果、歷次補強項目及 DOC08 待辦保留，不視為 test2 驗收結果。
本版資料庫名稱加 test2: 前綴，僅新虛擬資料庫，不移轉 test1。建議未來使用獨立測試 Origin 或另行確認部署方式；同源路徑不構成安全隔離。

Development checkpoint only: see docs/rotation-status.md. Do not deploy.

## concurrency-dev (not a release)
Durable epoch claim on rotation resume, rotation gate at record commit, fail-closed on security state read failure. Browser suite adds rotation and recovery checks. Node tests 7/7; Chromium attempt timed out, no browser result. Cross-window actual concurrent rotation, interruption, lock epoch write failure, storage isolation and iOS remain unverified. Retained old wraps/ciphertext are not a compromise-remediation guarantee. Do not deploy as production. Existing test2 DB prefix retained; use a separate test origin or fresh virtual DB.

## test2-rc1 — 第一批測試候選版（未結案）
新增儲存環境診斷、基本持久狀態格式檢查、背景撤銷待提交資料交易、跨視窗鎖定通知及憑證變更雙時鐘期限。通知僅輔助，非安全隔離或持久撤銷成功證明。保留 test2 資料庫前綴；測試請使用獨立 Origin 和虛擬資料。Node 7/7，瀏覽器因 ERR_BLOCKED_BY_ADMINISTRATOR 未執行。不可正式部署。原有待辦均保留。

## rc2 專項測試候選版
僅供獨立測試 Repository 使用，不可部署到正式區或覆蓋 rc1。首頁新增三批專項測試，分別 7、3、6 項。每項使用隨機 rc2 專用資料庫，不自動清除。既有 demo 及整合測試改用 rc2 專用名稱。核心 src 三檔不變。故障注入只在專項頁面暫時覆寫瀏覽器 API，finally 恢復。保持前景，不同時執行其他測試。模擬容量錯誤不等於實際磁碟容量測試；雙實例不等於實際雙視窗；時間倒退為持久時間模擬。尚需實際雙視窗、強制關閉輪替、Safari 與主畫面隔離、實際容量、跨備份 IV、80% 提醒及其他既有待驗證事項。診斷資訊更新問題未修正。測試候選版不代表安全驗收完成。

## rc3 修正候選版
基準 rc2 SHA-256 bac7272319b31da7d2d3ce496c2b3f0d56213271ac549c6ce2956bd0d31cd9c7。新建 rc3 專用虛擬資料庫及快取，禁止覆蓋舊版本。輪替最終交易原子替換舊有效密文及封裝，不再建立 archive，並刪除本次候選紀錄；交易失敗則保留舊有效資料及候選，可重新驗證並接續。既有 rc2 archive 不移轉、不清理；IV 帳冊保留（含仍可能使用的 recovery key）。不保證物理抹除或外部備份失效。新增使用量查詢及 80% 提醒（100萬次、100 GiB 暫定），保留上限。診斷更新採操作後、隱私事件及每秒刷新。新增 D01–D04 自動測試，原有 15+16 項保留。使用量提醒 UI、實際雙視窗、實際容量、iPhone 離線及其他待辦仍需實機驗證。備份還原強制輪替留待後續開發。不得正式部署。

## test3-rc1-partial
僅部分開發，限制及未完成事項見 docs/test3-partial.md。
