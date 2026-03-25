# Directory Structure

## Layout

```
RetailScanPro/
├── App.js                    # Root component — setup guard + tab navigator
├── index.js                  # Entry point — registerRootComponent
├── package.json              # Dependencies and scripts
├── app.json                  # Expo configuration
├── eas.json                  # EAS Build profiles
├── .gitignore
│
├── screens/                  # Full-page screen components
│   ├── InventoryScreen.js    # Product list, CRUD, barcode scan, stock mgmt (1076 lines)
│   ├── POSScreen.js          # Point-of-sale, cart, checkout flow (717 lines)
│   ├── SettingsScreen.js     # Store config + sales analytics dashboard (821 lines)
│   └── SetupScreen.js        # First-time store setup wizard (253 lines)
│
├── components/               # Reusable UI components
│   ├── BarcodeScanner.js     # Camera scanner with 3 modes (592 lines)
│   ├── CartItem.js           # Cart line item display (5.8KB)
│   ├── DiscountModal.js      # Discount application UI (12.5KB)
│   ├── PaymentSheet.js       # Cash/UPI payment flow (14KB)
│   ├── PinOverrideModal.js   # Manager PIN entry for overrides (7KB)
│   └── ReceiptPreview.js     # Receipt display with share/export (12.9KB)
│
├── db/                       # Database layer
│   ├── database.js           # SQLite init, schema, migrations (136 lines)
│   ├── products.js           # Product CRUD operations (183 lines)
│   ├── transactions.js       # Transaction CRUD + analytics queries (225 lines)
│   ├── settings.js           # Settings + PIN verification (79 lines)
│   └── overrides.js          # Override logging (36 lines)
│
├── utils/                    # Business logic utilities
│   ├── discount.js           # Discount engine, floor enforcement (66 lines)
│   ├── notifications.js      # Expiry notification scheduling (120 lines)
│   ├── receipt.js            # HTML receipt + PDF export + sharing (212 lines)
│   └── upi.js               # UPI deep-link builder (27 lines)
│
├── constants/                # Shared constants
│   └── theme.js              # Design system tokens (134 lines)
│
├── assets/                   # Static assets
│   ├── icon.png              # App icon
│   ├── adaptive-icon.png     # Android adaptive icon
│   ├── splash-icon.png       # Splash screen icon
│   └── favicon.png           # Web favicon
│
├── dist/                     # Build output
├── dist-test/                # Test build output
├── node_modules/             # Dependencies
└── .expo/                    # Expo cache
```

## Key Locations

| What | Where |
|------|-------|
| App entry | `index.js` → `App.js` |
| DB schema | `db/database.js` (lines 14–86) |
| DB migrations | `db/database.js` (lines 89–123) |
| Product CRUD | `db/products.js` |
| Transaction CRUD | `db/transactions.js` |
| Analytics queries | `db/transactions.js` (lines 113–223) |
| PIN hashing | `db/settings.js` (lines 16–55) |
| Discount logic | `utils/discount.js` |
| Receipt HTML | `utils/receipt.js` (lines 8–173) |
| UPI deep link | `utils/upi.js` |
| Design tokens | `constants/theme.js` |
| Barcode scanner | `components/BarcodeScanner.js` |
| Cart flow | `screens/POSScreen.js` |
| Inventory mgmt | `screens/InventoryScreen.js` |
| Analytics UI | `screens/SettingsScreen.js` |

## File Size Distribution
- **Largest files:** `InventoryScreen.js` (44KB), `SettingsScreen.js` (34KB), `POSScreen.js` (27KB)
- **Screens contain all styling** — `StyleSheet.create()` at bottom of each file
- **No separate CSS/style files** — All styles co-located with components

## Naming Conventions
- **Screens:** `PascalCase` + `Screen` suffix (e.g., `InventoryScreen.js`)
- **Components:** `PascalCase` (e.g., `BarcodeScanner.js`)
- **DB modules:** `camelCase` (e.g., `products.js`, `database.js`)
- **Utils:** `camelCase` (e.g., `discount.js`, `receipt.js`)
- **Functions:** `camelCase` with prefix — `get`, `create`, `update`, `delete`, `handle`
- **Constants:** `UPPER_SNAKE_CASE` (e.g., `COLORS`, `SPACING`, `FONT_SIZE`)
