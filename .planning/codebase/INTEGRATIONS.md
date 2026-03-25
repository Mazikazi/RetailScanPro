# External Integrations

## Database — SQLite (Local, Offline-First)
- **Library:** `expo-sqlite` via `SQLite.openDatabaseAsync('retailscan.db')`
- **Mode:** WAL journal, foreign keys enabled
- **Singleton pattern:** `db/database.js` caches DB instance in module-level `let db`
- **Schema:** 5 tables — `settings`, `products`, `transactions`, `transaction_items`, `override_log`
- **Migrations:** `runMigrations()` uses PRAGMA table_info to detect missing columns, adds via ALTER TABLE
- **No cloud sync** — fully offline, data stays on device

## Camera / Barcode Scanner
- **Library:** `expo-camera` (`CameraView` + `useCameraPermissions`)
- **Barcode types:** EAN-13, EAN-8, UPC-A, UPC-E, Code128, Code39, Code93, Codabar, ITF-14, QR
- **Modes:** Batch (continuous auto-scan), Tap-to-Scan, Manual Entry
- **Audio feedback:** Programmatic 3kHz WAV beep generated at runtime via `expo-av`

## UPI Payments
- **Deep link builder:** `utils/upi.js` → `buildUpiDeepLink()` generates `upi://pay?` URLs
- **QR rendering:** `react-native-qrcode-svg` renders UPI deep link as QR code in `PaymentSheet`
- **No payment gateway** — uses UPI deep links for peer-to-peer payment
- **UPI reference:** Manual entry of UTR/ref number after payment confirmation

## Receipt System
- **HTML generation:** `utils/receipt.js` → `generateReceiptHtml()` produces styled HTML receipt
- **PDF export:** `expo-print` → `Print.printToFileAsync()` converts HTML to PDF
- **Sharing:** `expo-sharing` → `Sharing.shareAsync()` shares PDF via OS share sheet (WhatsApp, etc.)
- **Currency:** Indian Rupee (₹), locale `en-IN`

## Notifications
- **Library:** `expo-notifications`
- **Use case:** Daily expiry alerts at 9:00 AM
- **Android channel:** `expiry-alerts` with HIGH importance
- **Scheduling:** `SchedulableTriggerInputTypes.DAILY` trigger
- **Permissions:** Requested on app launch, graceful fallback if denied

## Secure Storage
- **Library:** `expo-secure-store` (declared as plugin, not directly imported in visible code)
- **Use case:** Potentially for credential storage (plugin configured)

## Cryptography
- **Library:** `expo-crypto`
- **Use case:** SHA-256 hash of 4-digit manager PIN in `db/settings.js`
- **Pattern:** `Crypto.digestStringAsync(CryptoDigestAlgorithm.SHA256, pin)`

## Local Key-Value Storage
- **Library:** `@react-native-async-storage/async-storage`
- **Use case:** Cart persistence between sessions (`retailscan_cart` key)

## External APIs
- **None** — App is fully offline, no HTTP/REST/GraphQL calls
