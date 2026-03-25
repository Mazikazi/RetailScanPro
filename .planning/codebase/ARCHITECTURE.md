# Architecture

## Pattern
**Flat feature-based architecture** — No state management library, no context providers. Each screen manages its own state via React hooks. Business logic lives in utility modules and database layer functions.

## Application Layers

```
┌─────────────────────────────────────┐
│           App.js (Entry)            │  Setup guard → Tab Navigator
├───────────┬───────────┬─────────────┤
│ Inventory │    POS    │  Settings   │  3 bottom tabs
│  Screen   │  Screen   │  Screen     │
├───────────┴───────────┴─────────────┤
│         Components Layer            │  BarcodeScanner, CartItem,
│                                     │  DiscountModal, PaymentSheet,
│                                     │  PinOverrideModal, ReceiptPreview
├─────────────────────────────────────┤
│         Utils Layer                 │  discount.js, receipt.js,
│                                     │  upi.js, notifications.js
├─────────────────────────────────────┤
│         Database Layer (db/)        │  database.js, products.js,
│                                     │  transactions.js, settings.js,
│                                     │  overrides.js
├─────────────────────────────────────┤
│         expo-sqlite (WAL)           │  retailscan.db
└─────────────────────────────────────┘
```

## Entry Point & Boot Flow
1. `index.js` → `registerRootComponent(App)`
2. `App.js` initializes DB via `getDatabase()`, checks `isSetupComplete()`
3. If not setup → `SetupScreen` (store name, UPI, manager PIN)
4. If setup done → Bottom tab navigator with 3 tabs

## Navigation
- **Type:** Bottom Tab Navigator (`@react-navigation/bottom-tabs`)
- **Tabs:** Inventory, POS (default), Settings
- **No stack navigation** used despite `native-stack` being installed
- **Modal navigation:** Handled via React `<Modal>` components within screens

## Data Flow

### POS Transaction Flow
```
Barcode Scan → getProductByBarcode() → Add to Cart (useState)
         ↓
Cart stored in AsyncStorage (persist across sessions)
         ↓
Apply Discounts (floor enforcement via utils/discount.js)
         ↓
Override PIN check if below min price (db/settings.js)
         ↓
Checkout → PaymentSheet (Cash/UPI) → createTransaction()
         ↓
Receipt → generateReceiptHtml() → exportReceiptPdf() → shareReceipt()
```

### Inventory Flow
```
Scan/Manual → Check existing product → Create or Edit form
         ↓
Save → createProduct() / updateProduct()
         ↓
Add Stock → addStock() (with optional expiry date update)
         ↓
Delete → Soft delete (deleted_at timestamp)
```

## Key Abstractions

### Database Singleton — `db/database.js`
- `getDatabase()` — Lazy-init SQLite with WAL mode and foreign keys
- `initializeTables()` — Creates all 5 tables idempotently
- `runMigrations()` — Column-level migrations via PRAGMA table_info
- `resetDatabase()` — Drop all tables and reinitialize

### Discount Engine — `utils/discount.js`
- `applyDiscount()` — Percentage or flat discount with min-price floor enforcement
- `calculateCartTotals()` — Aggregate subtotal, discount, grand total
- Auto-capping: Discounts capped at `min_selling_price` unless overridden

### Manager PIN Override — `db/settings.js` + `db/overrides.js`
- SHA-256 hashed PIN stored in settings table
- Override temporarily removes min_selling_price floor (sets to 0)
- Override actions logged in `override_log` table

## State Management
- **No Redux/Zustand/Context** — Pure `useState`/`useCallback`/`useEffect`
- **Screen-level state** — Each screen fully self-contained
- **Data refresh:** `useFocusEffect` reloads data when tab gains focus
- **Cart persistence:** AsyncStorage under key `retailscan_cart`
