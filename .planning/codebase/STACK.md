# Technology Stack

## Languages & Runtime
- **JavaScript (ES2020+)** — All source files are `.js` (no TypeScript)
- **React 19.1.0** — Latest React with hooks
- **React Native 0.81.5** — New Architecture enabled (`newArchEnabled: true`)
- **Expo SDK 54** (`expo ~54.0.33`) — Managed workflow

## Framework & Build
- **Expo Managed Workflow** — No bare native code
- **EAS Build** — `eas.json` with `development`, `preview`, and `production` profiles
- **Entry Point:** `index.js` → `registerRootComponent(App)` → `App.js`
- **Platform:** Android primary (`com.retailscanpro.app`), iOS support configured

## Core Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `expo-sqlite` | ~16.0.10 | Local SQLite database (WAL mode) |
| `expo-camera` | ~17.0.10 | Barcode scanning via `CameraView` |
| `expo-av` | ~16.0.8 | Beep sound on scan (programmatic WAV) |
| `expo-crypto` | ~15.0.8 | SHA-256 hashing for manager PIN |
| `expo-print` | ~15.0.8 | PDF receipt generation |
| `expo-sharing` | ~14.0.8 | Share receipts via WhatsApp/etc |
| `expo-notifications` | ~0.32.16 | Expiry alert scheduling |
| `expo-secure-store` | ~15.0.8 | Secure credential storage |
| `expo-font` | ~14.0.11 | Custom font loading |
| `@react-navigation/native` | ^7.1.28 | Navigation container |
| `@react-navigation/bottom-tabs` | ^7.14.0 | Bottom tab navigator |
| `@react-navigation/native-stack` | ^7.13.0 | Stack navigation (imported but unused) |
| `@expo/vector-icons` | ^15.0.3 | Ionicons icon set |
| `@react-native-async-storage/async-storage` | 2.2.0 | Cart persistence |
| `react-native-qrcode-svg` | ^6.3.21 | UPI QR code rendering |
| `react-native-svg` | ^15.15.3 | SVG support for QR codes |
| `qrcode` | ^1.5.4 | QR code generation |
| `uuid` | ^13.0.0 | UUID generation (imported but custom UUID used) |
| `react-native-safe-area-context` | ~5.6.0 | Safe area handling |
| `react-native-screens` | ~4.16.0 | Native screen optimization |

## Configuration Files
- `app.json` — Expo config (splash, icons, permissions, plugins)
- `eas.json` — EAS Build profiles (dev/preview/production)
- `package.json` — Dependencies and scripts
- `.gitignore` — Standard Expo gitignore

## Scripts
- `npm start` → `expo start`
- `npm run android` → `expo start --android`
- `npm run ios` → `expo start --ios`
- `npm run web` → `expo start --web`

## Android Permissions
- `CAMERA` — Barcode scanning
- `RECORD_AUDIO` — Required by expo-camera (not actively used)
