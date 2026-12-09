# test4-rc4 開發紀錄（2026-12-08）

## 範圍及基準

依第 07-9-14-3-6-7-9 步授權，在 rc3 獨立解壓副本開發。rc3 SHA-256：`af2e5b0802f8285daf1ab080e7a9b01ef305af4e3f0c0835871cd33688e0ce08`。test3-rc2、test4-rc1、rc2、rc3 四份 SHA-256 核對成功；已保存的 GitHub 分支 ZIP 111 份檔案與 rc3 一致，DOC01～DOC08 原文 8/8 一致。沒有連線至 GitHub，沒有接觸環境 A/B/C 或任何使用者瀏覽器資料庫。各模型測試僅使用獨立虛擬資料；原版回歸測試中既有的候選取消等操作也僅在該次新建的模型資料庫執行。

## BUG-T4-003：P1 未結案

實際環境 A 在 08:42:43 提交回傳 RESTORE_CONFIRMATION，之後仍可讀 n=2、revision=2，兩個候選 READY/base，歷史空。無法回溯該次內部條件。rc3 模型獨立重現短暫隱藏後提交 REVOKED、再次準備 BUSY（仍 UNLOCKED、n=2、READY），以及鎖定／解鎖後提交 RESTORE_CONFIRMATION；兩個路徑不等於已確認實際 A 根因。沒有延長前景／背景鎖定設定或削弱實際提交 guard。

## 實作內容

- T4C01：commitRestore 保留 Error.message=RESTORE_CONFIRMATION，細分 Error.reason：RESTORE_BUSY、RESTORE_CANDIDATE_INVALID、RESTORE_TOKEN_MISMATCH、RESTORE_AUTH_REQUIRED。舊版移轉無候選也回傳相容錯誤及細分原因；非 legacy 候選仍拒絕。其他原有錯誤代碼保持。
- T4C02：getRestoreEligibility(token) 查詢記憶體候選、忙碌、token、現行資料／安全版本、可見性、READY job。只回傳 eligible/reason/受限 detail；不寫入持久化資料，不接管舊候選，可能觸發原有必要鎖定。查詢僅為當下提示；實際提交仍重新執行原有安全驗證、原子交易。跨視窗變更發生在查詢之後仍由提交 guard 拒絕。
- T4C03/04：可見性隱藏即清除已失效的記憶體候選；不刪除 READY。READY 交易完成至建立記憶體候選之間再檢查本機 guard。手動／自動鎖定與 visibilitychange 撤銷 UI 資格和勾選，查詢結果同步畫面；選取檔案／來源變更拒絕提交（需先鎖定／解鎖並重新準備）。未勾選明確授權不啟用提交按鈕；UI 保護非安全邊界。資料異動後仍可能需鎖定解除記憶體候選，不自動清理持久化資料。
- T4C05：新增狀態原因與授權 Boolean 診斷，不輸出密碼、復原碼、DEK、備份明文、附件內容。既有虛擬資料操作日誌保留。
- T4C06：既有 READY、原資料及歷史保留，不自動接管／提交／取消／刪除；資料庫 v2、13 stores、命名空間、ZIP 格式、備份密碼、安全備份收據、原始交易切換邏輯不變。
- T4C07/08：新增 BC01～BC20 模型/API 專項、UI-M01～04 DOM/交易模型，實機頁面可查詢提交資格及驗證虛擬附件內容。另提供未實際跑通的可選 Playwright 本機 UI 測試腳本。Windows Edge、Mac Safari、iPhone 仍須實機驗收。
- 版本 `1.0.0-beta.1-test4-rc4`；SW cache `security-core-test4-rc4-shell-1`，不清除 rc3/其他快取；manifest id/scope 不變。

## 已執行測試

| 套件 | 通過 | 失敗 | 證據 |
|---|---:|---:|---|
| Node 單元（含 4 項 ISO） | 29 | 0 | node.txt |
| 既有 57 項模型回歸（15+7+3+6+4+8+9+5） | 57 | 0 | regression-model.txt |
| B01～B16 模型 | 16 | 0 | backup-model.txt |
| SB01～SB13 模型 | 13 | 0 | safety-model.txt |
| BC01～BC20 模型 | 20 | 0 | commit-model.txt |
| UI-M01～04 DOM/交易模型 | 4 | 0 | ui-model.txt |

以上共 139 個自動測試執行結果（包含不同層的重疊覆蓋），不是 139 個獨立實機驗收，也不等於 116 項已結案。116 項規劃 = 57+16+10 ISO+13+20；ISO 全套實機、所有既有待驗證事項仍保留。先前並行執行曾因工具逾時中斷，完整最終紀錄另行重跑。BC19 初次斷言使用 API 未提供的 attachments 欄位；改為檢查 attachmentBytes=14，再核對歷史匯出記錄和附件數量，未變更歷史 API。保存初次未完成紀錄。SB12 另驗證歷史匯出還原實際內容。

Chromium 144.0.7559.96 可以啟動，但本機 HTTP 測試網址被管理政策拒絕 `net::ERR_BLOCKED_BY_ADMINISTRATOR`。未完成真實 IndexedDB、真實 UI、檔案選擇、背景或實際瀏覽器關閉測試。不繞過政策。`tests/commit-ui-browser.py` 是可選的獨立 localhost 測試腳本（需 Playwright/Chromium），已靜態語法檢查但未實際跑通；先前容器嘗試版本在 docs 日誌中保留錯誤。BC 瀏覽器頁的 BC08～BC10 顯示 PENDING，BC11 只測新核心實例，非瀏覽器關閉。BC01/16/18～20 的 API/DOM 模型不能代替實機操作。

## 後續實機驗收（另取得部署與測試授權）

先核對 ZIP/SHA、版本、SW、cache、資料庫命名、既有 READY 及原環境，不清除任何資料。使用新測試識別，不使用環境 A/B/C 進行新的切換。以同一頁一次完成已授權的操作，避免準備候選後為回報 ChatGPT 而切換分頁。BC01/16/18/19：建立虛擬 n=1、附件，下載一般加密 ZIP；更新 n=2、下載並保存安全 ZIP；先選妥兩份檔案、準備候選，檢查資格、未授權時提交停用、勾選一次明確授權、提交一次；成功應 COMMITTED/requiresLogin，重新解鎖觸發核心驗證，讀 n=1、驗證虛擬附件內容、查狀態 VERIFIED、列出 base 歷史及保留舊 READY。若失敗立即停止，保存完整拒絕原因及操作日誌，不重試。BC07/08/09/10/11/12/13：獨立虛擬識別測手動鎖定、真實前景閒置、短暫分頁隱藏、背景鎖定、關閉重開；確認 READY 保留但 UI 資格失效，重新解鎖不接管；重新準備須先核對安全備份且明確授權。BC14/15：在獨立虛擬識別的同工作階段或第二視窗寫入，提交須拒絕；BC20：新安全備份後連續還原，兩份歷史完整。各項實際切換另有測試授權，不對既有環境操作。

BUG-T4-003 仍 P1 未結案；沒有部署，沒有正式或既有測試資料庫異動。既有規格、DOC、HR/BL/BK、PV、V、DG、ME、CC、IC、ISO 等所有未結案及原測試紀錄保留。V12 檔案選取欄位清除功能未納入本次修正。真正原因仍須透過實機診斷及正向還原確認。建議下一步為開發產出安全總檢核，再另行授權測試部署。
