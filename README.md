# 🏪 RetailScan Pro

[![React Native](https://img.shields.io/badge/React_Native-0.81.5-61DAFB?logo=react&logoColor=black&style=flat-squared)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-54.0.33-000000?logo=expo&logoColor=white&style=flat-squared)](https://expo.dev/)
[![SQLite](https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite&logoColor=white&style=flat-squared)](https://sqlite.org/)
[![OWASP Compliant](https://img.shields.io/badge/OWASP_Compliant-A03%3A2021-green?style=flat-squared)](#-security--owasp-compliance)
[![Platform](https://img.shields.io/badge/Platform-Android_%7C_iOS-blue?style=flat-squared)](#)

RetailScan Pro is a secure, high-performance, offline-first mobile Point of Sale (POS) and Inventory Management system built with React Native and Expo. Perfect for small to medium-sized retail operations, the app enables zero-latency barcode scanning, stock tracking, sales reporting, and automated digital receipts directly on the device.

---

## ✨ Features

- **📷 Zero-Latency Barcode Scanning**: Tap into the native camera to scan barcodes instantly using `expo-camera` to lookup products or add items to cart.
- **🛒 Offline-First Point of Sale (POS)**: Perform lightning-fast cart operations, checkout processing, and register transactions completely offline.
- **🏷️ Product & Category Management**: Seamlessly add, update, catalog, and restock inventory. Auto-generates clean, structured product categories.
- **📊 Real-Time Business Analytics**: 
  - Daily & monthly charts tracking revenue, costs, and profit margins.
  - Dynamic product sales insights ranking top-moving items.
  - Comprehensive history of past transactions.
- **📱 UPI QR Payment Integration**: Dynamically builds UPI payment deep-links (`upi://pay`) and renders QR codes instantly for fast customer scanning.
- **🧾 Instant PDF & Shareable Receipts**: Formats clean, modern customer invoices, saves them locally, and exposes native iOS/Android sharing menus.
- **🔒 Manager PIN Overrides**: Secures sensitive price overrides and settings behind cryptographic verification.

---

## 🏗️ Architecture & Core Structure

```filepath
RetailScanPro/
├── assets/             # Branding icons, splash screens, and sounds
├── db/                 # Local offline database models & queries
│   ├── database.js     # DB initialization, tables structure, & auto-migration lifecycle
│   ├── products.js     # Products table CRUD operations
│   ├── transactions.js # Transactions, transaction items, & analytics queries (OWASP-secured)
│   ├── settings.js     # Setup options and cryptographic manager PIN functions
│   └── categories.js   # Dynamic category and stock-count grouping
├── components/         # Reusable UI component modules
│   ├── BarcodeScanner.js # Native camera overlay and scanning handler
│   ├── PaymentSheet.js   # Cash & UPI processing drawer
│   ├── ReceiptPreview.js # Interactive PDF receipt generator 
│   ├── DiscountModal.js  # Cart discount and value adjustments
│   └── PinOverrideModal.js # Secured manager clearance challenge
├── screens/            # Application view pages
│   ├── SetupScreen.js  # Onboarding/Store registration flow
│   ├── POSScreen.js    # Register interface, cart handling, and scan log
│   ├── InventoryScreen.js # Stock control and barcode register page
│   └── ...analytics    # Daily, Monthly, and Product Insights screens
├── utils/              # Decoupled utility controllers
│   ├── receipt.js      # HTML template mapping for print exports
│   └── upi.js          # Secure payment deep-link builders
└── App.js              # Application entry point with DB boots & setup routes
```

---

## 🔒 Security & OWASP Compliance

RetailScan Pro is engineered with key security practices conforming to modern **OWASP (Open Web Application Security Project)** guidelines:

- **🛡️ SQL Injection Prevention (OWASP A03:2021-Injection)**:
  Every database controller within `db/` interacts with SQLite using fully parameterized statement bindings (`?` values and arrays). Dynamically generated statements (like dates or analytics timeframes) utilize secure SQL concatenation (`||`) to prevent string-based injection vectors.
- **🔑 Cryptographic Credentials (OWASP A02:2021-Cryptographic Failures)**:
  Manager access PINs are cryptographically hashed using SHA-256 via native `expo-crypto` before ever hitting local storage.
- **📡 Parameter Encoding**:
  External interfaces (like payment deep-links) are dynamically built via standard `URLSearchParams` to ensure automatic, sanitizing URL encoding of payee names and numbers.
- **📝 Secure Logging (OWASP A09:2021)**:
  No runtime environment logs write raw sensitive fields or internal keys to the standard standard-out stream.

---

## 🚀 Getting Started

### Prerequisites

Make sure you have Node.js and the Expo CLI installed on your machine.

- Node.js: `v18.x` or higher
- Expo CLI: `npm install -g expo-cli`
- Physical device running **Expo Go** (Android/iOS) or a local emulator.

### Local Installation

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/Mazikazi/RetailScanPro.git
   cd RetailScanPro
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Start the Expo Development Server**:
   ```bash
   npm start
   ```
   *Alternative commands*:
   - Run on Android: `npm run android`
   - Run on iOS: `npm run ios`

4. **Scan & Run**:
   Open your terminal, scan the generated QR code using the **Expo Go** application on your physical device, and watch the app boot!

---

## 📦 Bundling & Native Distribution

This project is optimized for building native binaries (`.apk` / `.aab` for Android and `.ipa` for iOS) via **EAS Build**:

- **Configure Build Profiles (`eas.json`)**:
  ```bash
  eas build:configure
  ```
- **Build Local Android APK (Preview)**:
  ```bash
  eas build --platform android --profile preview
  ```
- **Build Production Ready Release**:
  ```bash
  eas build --platform all --profile production
  ```

---

## 📄 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
