# Concerns & Technical Debt

## 🔴 High Priority

### Duplicate UUID Generators
The `generateId()` function is copy-pasted in 3 files: `db/products.js`, `db/transactions.js`, `db/overrides.js`. The `uuid` package is installed but never used.
- **Risk:** Inconsistent ID generation, unused dependency bloat
- **Fix:** Use the `uuid` package or extract shared utility

### No Automated Tests
Zero test coverage. No test framework, no test files, no CI pipeline.
- **Risk:** Regressions go undetected, risky refactoring
- **Fix:** Add Jest + React Native Testing Library, start with `utils/discount.js`

### Large Screen Files
- `InventoryScreen.js` — **1,076 lines** (44KB)
- `SettingsScreen.js` — **821 lines** (34KB)
- `POSScreen.js` — **717 lines** (27KB)
- **Risk:** Hard to maintain, all logic + styles in one file
- **Fix:** Extract sub-components, move styles to separate files

### Remaining console.error Calls
Several `console.error()` calls remain across the codebase despite a previous cleanup pass.
- **Risk:** Noise in production logs, potential info leaks
- **Fix:** Replace with proper error handling or silent fallbacks

## 🟡 Medium Priority

### No Input Validation on Database Layer
- DB functions trust all inputs — no schema validation before queries
- `parseFloat()` and `parseInt()` fallback to 0 on invalid input
- **Risk:** Bad data in SQLite, silent price errors
- **Fix:** Add input validation at DB layer boundaries

### Inline SQL Strings
All SQL queries are template literals embedded in functions, no separation.
- **Risk:** Harder to audit, no query reuse, potential SQL injection (though parameterized)
- **Fix:** Acceptable for current scale, consider query builder for growth

### Cart Persistence via AsyncStorage
Cart is serialized/deserialized as JSON on every change.
- **Risk:** Race conditions on rapid cart updates, stale cart data
- **Fix:** Debounce AsyncStorage writes, consider SQLite-backed cart

### Date Handling
- Expiry dates stored as `YYYY-MM-DD` strings, compared lexicographically
- Date formatting uses manual string splitting instead of a date library
- **Risk:** Timezone issues, locale-dependent parsing
- **Fix:** Acceptable for current scope, but consider `date-fns` for growth

### Unused Dependencies
- `uuid` — Installed but custom UUID generator used instead
- `@react-navigation/native-stack` — Imported nowhere in the codebase
- **Fix:** Remove unused packages to reduce bundle size

## 🟢 Low Priority

### No TypeScript
All files are plain JavaScript with no type checking.
- **Risk:** Type errors at runtime, harder onboarding
- **Fix:** Gradual TypeScript migration starting with `db/` layer

### No Error Boundary
App has no React Error Boundary component.
- **Risk:** Unhandled render errors crash the entire app
- **Fix:** Add ErrorBoundary wrapper in `App.js`

### No Loading States for Analytics
Settings screen loads 6 data sources in parallel with no skeleton/shimmer UI.
- **Risk:** Flash of empty content on slow devices
- **Fix:** Add loading skeleton

### BarcodeScanner Beep Sound
Beep is generated as a programmatic WAV in JavaScript (base64-encoded).
- **Risk:** Audio quality varies, memory usage for base64 blob
- **Fix:** Use a bundled sound asset file instead

### Hardcoded Strings
User-facing strings are hardcoded throughout components (no i18n).
- **Risk:** Cannot localize without touching every file
- **Fix:** Extract strings to constants if localization needed

## Security

### PIN Security
- 4-digit manager PIN hashed with SHA-256 (no salt)
- **Risk:** Rainbow table attacks (only 10,000 possibilities)
- **Mitigation:** Acceptable for offline store management, not protecting sensitive data

### No Data Encryption
SQLite database is unencrypted on device.
- **Risk:** Data accessible if device is rooted
- **Mitigation:** Expo SecureStore plugin configured but primary data in plain SQLite

## Performance

### FlatList Optimization
Product list in InventoryScreen uses basic FlatList without:
- `getItemLayout` for fixed-height items
- `windowSize` tuning
- `maxToRenderPerBatch`
- **Risk:** Scroll jank with large product catalogs (500+ items)

### Analytics Queries
`getOverallAnalytics()` scans all transactions without pagination or caching.
- **Risk:** Slow dashboard load with thousands of transactions
- **Fix:** Add materialized aggregates or cache recent results
