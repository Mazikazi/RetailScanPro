# Testing

## Current State
**No automated tests exist.** The project has no test framework configured, no test files, and no test scripts in `package.json`.

## What's Missing
- No unit tests for business logic (`utils/discount.js`, `db/` modules)
- No component tests for screens or components
- No integration tests for transaction flows
- No E2E tests
- No CI/CD pipeline configured
- No lint configuration (no ESLint/Prettier config files)

## Manual Testing Surface
The app is currently tested manually. Key test scenarios:

### Critical Paths
1. **First-time setup flow** — Store name, UPI, PIN → completes setup
2. **Product CRUD** — Create, edit, delete, add stock via scan or manual
3. **POS checkout flow** — Scan → cart → discount → payment → receipt
4. **Discount floor enforcement** — Discount cannot go below `min_selling_price`
5. **Manager PIN override** — Bypass discount floor with 4-digit PIN
6. **Receipt generation** — HTML → PDF → Share

### Edge Cases
- Scanning unknown barcode (product not found alert)
- Out-of-stock product scan
- Cart persistence across app sessions
- Multiple scans of same barcode (debounce)
- DB migration for existing installs (new columns)
- Expiry notification scheduling and display

## Recommended Test Strategy
1. **Unit tests** — `utils/discount.js` (pure functions, easy to test)
2. **DB layer tests** — `db/products.js`, `db/transactions.js` with in-memory SQLite
3. **Component tests** — BarcodeScanner mode switching, CartItem rendering
4. **E2E tests** — Detox or Maestro for full checkout flow
