# 技術架構及功能介面

## 模組

Auth、Session、Privacy、Crypto、Recovery、Rate Limit、Storage、Compatibility、Security UI、Security Error。安全核心統一授權；各 PWA 固定版本本地部署，不直接取得 DEK。外觀可自訂，安全規則不可繞過。 \## 暫定 API initialize、createAccount、unlock、lock、getSecurityState、changePassword、resetPassword、replaceRecoveryKey、secureRead、secureWrite、secureDelete、updateSettings、checkCompatibility。參數、錯誤碼、非同步契約待設計；刪除須遵守宿主業務規則。 \## 狀態 UNINITIALIZED、LOCKED、AUTHENTICATING、UNLOCKED、RATE_LIMITED、SECURITY_ERROR、RECOVERING、ROTATING。僅 UNLOCKED 且通過背景／期限／版本閘門允許一般資料操作。復原與輪替僅限指定作業。請求狀態與交易階段不是新增安全狀態。 \## 實作邊界 Web Crypto、IndexedDB、Service Worker；交易前完成加密，交易內不等待 Web Crypto；使用 session generation、security revision、lock epoch。通知僅提示，持久狀態為準。暫時可匯出 DEK 必須配置合法非空 usages，以核心介面限制用途。不同 Origin 優先；同源腳本非安全邊界。 \## 預定目錄 src/、ui/、config/、tests/、demo/、docs/、dist/、README.md、CHANGELOG.md、VERSION。未建立實際程式。

------------------------------------------------------------------------

文件版本：V1.0.0｜2026-12-01｜核心規格有條件定版／待原文追溯及技術驗證
