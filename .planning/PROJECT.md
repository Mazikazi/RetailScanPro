# RetailScan Pro

## What This Is

An offline-first point-of-sale (POS) mobile app for small Indian retail stores. Built with Expo/React Native, it handles barcode scanning, inventory management, checkout with UPI/cash payments, receipt generation, and sales analytics — all without internet connectivity.

## Core Value

A store owner can scan products and complete sales in seconds — fast, reliable checkout that works offline.

## Requirements

### Validated

<!-- Shipped and confirmed working — inferred from existing codebase -->

- ✓ Barcode scanning with 3 modes (batch, tap, manual) — existing
- ✓ Product CRUD with barcode/custom code support — existing
- ✓ Inventory management with stock tracking — existing
- ✓ Expiry date tracking with configurable alerts — existing
- ✓ POS checkout with cart management — existing
- ✓ Discount engine with min-price floor enforcement — existing
- ✓ Manager PIN override for discount limits (SHA-256 hashed) — existing
- ✓ UPI payment via deep link + QR code generation — existing
- ✓ Cash payment flow — existing
- ✓ HTML receipt generation with PDF export and sharing — existing
- ✓ Sales analytics (daily, monthly, overall) — existing
- ✓ First-time store setup wizard — existing
- ✓ Cart persistence across sessions (AsyncStorage) — existing
- ✓ Expiry notification scheduling (daily at 9 AM) — existing
- ✓ Soft delete for products — existing
- ✓ Database migrations for schema evolution — existing

### Active

<!-- Current scope: Full UI/UX overhaul -->

- [ ] Modernize visual design across all screens with premium aesthetics
- [ ] Implement smooth animations and micro-interactions
- [ ] Redesign color scheme (currently Indigo/Purple — open to change)
- [ ] Improve POS tap-to-scan button ergonomics (currently hard to reach)
- [ ] Add loading states, skeleton screens, and progress indicators
- [ ] Polish typography and information hierarchy
- [ ] Improve touch targets and gesture-based interactions
- [ ] Add transitions between screens and modal presentations
- [ ] Refine receipt/payment screens for customer-facing professionalism
- [ ] Improve inventory list readability and scan flow

### Out of Scope

- New features (no new functionality, focus is UI/UX only) — keeps scope contained
- Backend/API integration — app remains offline-first
- TypeScript migration — separate concern
- Database schema changes — no data model changes needed
- Multi-store support — future milestone

## Context

- **Existing codebase:** ~29 source files, fully functional MVP
- **Tech stack:** Expo SDK 54, React Native 0.81, expo-sqlite, expo-camera
- **Design system:** `constants/theme.js` with COLORS, SPACING, FONT_SIZE, SHADOWS tokens
- **Screen sizes:** InventoryScreen (1,076 lines), SettingsScreen (821 lines), POSScreen (717 lines) — all contain co-located styles
- **Codebase map:** Available at `.planning/codebase/` (7 documents)
- **Primary users:** Indian retail store owners and their staff
- **Customer-facing:** Receipt and payment screens are visible to customers

## Constraints

- **Platform:** Expo managed workflow (no bare native modules)
- **Offline-first:** All changes must work without internet
- **No breaking changes:** Existing functionality must continue working identically
- **Performance:** Must remain smooth on budget Android devices
- **Compatibility:** Must preserve existing database and data structures

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| UI-only overhaul (no new features) | Keep scope tight, deliver quality polish | — Pending |
| Open to new color scheme | Current Indigo/Purple can be refreshed | — Pending |
| Fix tap-to-scan ergonomics | User-reported pain point in daily use | — Pending |
| Preserve existing theme.js token system | Reuse design system architecture, update values | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-03-25 after initialization*
