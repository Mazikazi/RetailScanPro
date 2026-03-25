# Code Conventions

## Code Style
- **Language:** JavaScript (ES2020+), no TypeScript
- **Module system:** ES Modules (`import`/`export`)
- **Component style:** Functional components with hooks only (no class components)
- **Formatting:** 4-space indentation, single quotes for strings, semicolons optional (mixed)

## React Patterns

### Hooks Used
- `useState` — All local state
- `useEffect` — Side effects (sound loading, cart persistence)
- `useCallback` — Memoized callbacks for data loading
- `useRef` — Mutable refs (scan debouncing, alert tracking)
- `useFocusEffect` (React Navigation) — Reload data when screen gains focus

### Component Patterns
- **Screen components:** Default export, contain all state, render full page
- **Utility components:** Default export, receive props for data and callbacks
- **Co-located styles:** `StyleSheet.create()` at bottom of each file
- **No prop drilling prevention** — Direct prop passing, no Context API

### State Update Patterns
```javascript
// Functional setState for cart operations
setCart((prev) => prev.map((item) =>
    item.product_id === productId ? { ...item, ...updates } : item
));
```

## Database Patterns

### Singleton Access
```javascript
const db = await getDatabase();  // Every DB function starts with this
```

### ID Generation
Custom UUID v4 generator (inlined in `products.js`, `transactions.js`, `overrides.js`):
```javascript
function generateId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ...);
}
```
Note: `uuid` package is installed but not used — custom generator is used instead.

### Query Patterns
- **Read:** `db.getAllAsync()` for lists, `db.getFirstAsync()` for single records
- **Write:** `db.runAsync()` for INSERT/UPDATE
- **Batch:** `db.execAsync()` for multi-statement SQL (table creation)
- **Atomic:** `db.withTransactionAsync()` for transaction creation

### Soft Delete
Products use `deleted_at` column — `WHERE deleted_at IS NULL` in all queries.

## Error Handling
- **Try/catch** in all async functions
- **`console.error()`** for error logging (no error reporting service)
- **`Alert.alert()`** for user-visible errors
- **Graceful fallbacks:** Functions return empty arrays/objects on error, don't crash

## Naming Conventions

| Type | Convention | Example |
|------|-----------|---------|
| Screens | PascalCase + Screen | `InventoryScreen` |
| Components | PascalCase | `BarcodeScanner` |
| Functions | camelCase | `getAllProducts`, `handleSave` |
| DB functions | camelCase (verb+noun) | `createProduct`, `getSettings` |
| Event handlers | handle + Action | `handleScan`, `handleCheckout` |
| State setters | set + Name | `setCart`, `setShowScanner` |
| Constants | UPPER_SNAKE_CASE | `COLORS`, `CART_STORAGE_KEY` |
| DB columns | snake_case | `buying_price`, `created_at` |

## Design System Usage
All styling uses tokens from `constants/theme.js`:
- `COLORS.primary`, `COLORS.textPrimary`, etc.
- `SPACING.md`, `SPACING.xl`, etc.
- `FONT_SIZE.body`, `FONT_WEIGHT.bold`, etc.
- `BORDER_RADIUS.md`, `SHADOWS.sm`, etc.

No hardcoded colors/sizes in component styles — all reference theme tokens.

## Currency & Locale
- **Currency:** Indian Rupee (₹)
- **Locale:** `en-IN` for date/number formatting
- **Price precision:** `toFixed(2)` for display, stored as `REAL` in SQLite
- **Rounding:** `Math.round(value * 100) / 100` in discount calculations
