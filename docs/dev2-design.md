# dev2 技術設計增量
憑證更新：先驗證並取得 DEK，交易外建立新封裝；交易內核對 epoch/revision，原子寫入 credentials/securityState/rateLimits。成功或失敗均要求重新登入。復原只允許重設，不提供一般資料操作。暫定整個操作五分鐘上限，背景取消。原型沿用原有格式及 600000 次 PBKDF2；未驗證 iPhone 效能。新密碼與舊密碼相同的復原判定尚未完成。所有未完成項目見 README。不可部署或使用真實資料。
