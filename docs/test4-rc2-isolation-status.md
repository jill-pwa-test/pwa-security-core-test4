# test4-rc2 隔離調整及測試紀錄

第 07-9-13-4-2～4-3 步。基準 SHA-256：cb4827d2a4768357aac6c84e749f3230713f589b5130810728a882df1c9a0042。

## 結果
- Node 28/28；回歸模型 57/57；備份模型 16/16。原始輸出見 test4-rc2-logs。
- JS/MJS 語法 28/28；SW 快取清單 27/27 存在。
- 原有文件及規格原文未修改；無移除檔案。
- ISO01 Repository 尚未建立；ISO02/03/04 命名已實作；ISO05 無 sessionStorage 使用；ISO06/07/08 靜態設定完成；ISO09 僅虛擬資料；ISO10 B16 模型通過；ISO11 無全域清除操作；ISO12 舊版來源限定專屬虛擬資料庫。
- ISO-T01/02/09 有單元或模型證據；ISO-T07 B16 模型證據；ISO-T03/04/05/06/08/10 仍須真實瀏覽器驗收。全部 ISO-T01～10 均須實機確認。
- 同 Origin 非安全邊界，不能防止同源惡意程式。舊版 adapter 的實際來源 DB 存取在本測試包刻意停用，保留解密及虛擬移轉功能；正式整合須另行授權。沒有新增 sessionStorage 操作或快取刪除。
- 未建立 Repository、未部署、未操作真實 IndexedDB。保留 rc1 所有待驗證事項及舊版 JSON 暫緩。

## 實機操作
1. 使用既有測試帳號建立 pwa-security-core-test4，部署前核對 SHA。只使用虛擬資料。
2. 先記錄第二批版本及測試資料識別、筆數，保持鎖定。開啟第三批首頁，確認 SW scope、manifest id、版本及快取名稱。
3. 執行既有 57 項及 B01～B16，檢查 IndexedDB 名稱均以 security-core-test4: 開頭；B16 不開啟第二批資料庫。
4. 附件手動工具建立識別，核對 localStorage 專屬 key；sessionStorage 不應新增未隔離 key。測試離線、重新開啟及多視窗。
5. 舊版移轉僅使用虛擬 fixture；核對原來源保留。檢查第二批原資料、版本、快取仍存在，勿清除任何資料。
6. iPhone Safari 及主畫面安裝確認獨立識別、離線及資料保留；未能直接觀察的項目記待驗證。

## 修改檔案
- README.md
- VERSION
- index.html
- manifest.webmanifest
- package.json
- src/core.js
- src/legacy-migration.js
- src/storage.js
- sw.js
- tests/attachment-manual.js
- tests/backup-manual.html
- tests/backup-manual.js
- tests/backup-suite.js
- tests/legacy-fixture.js

## 新增程式及測試
- src/test-environment.js
- tests/isolation.test.js
